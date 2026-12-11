import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { RedisService } from '../../infrastructure/cache/redis.service';
import { EmailService } from '../../infrastructure/email/email.service';
import { CreateCheckoutSessionDto, InviteCollaboratorDto, InvoiceRecordDto } from './dto/billing.dto';
import { CANONICAL_PLANS } from '@repo/shared';
import Stripe from 'stripe';

export interface BillingEventItem {
  id: string;
  type: string;
  tier: string;
  amount: string;
  handle: string;
  timestamp: string;
  status: 'Paid' | 'Active' | 'Refunded' | 'Pending';
}

export interface TeamMemberItem {
  id: string;
  name: string;
  email: string;
  role: string;
  status: 'Active' | 'Pending';
  statusDetail?: string;
  auth: string;
  initials: string;
}

const DEFAULT_TEAM_MEMBERS: TeamMemberItem[] = [
  {
    id: 'mem_1',
    name: 'Workspace Owner',
    email: 'creator@onelink.bio',
    role: 'Platform Owner',
    status: 'Active',
    auth: '2FA Enforced',
    initials: 'CV',
  },
  {
    id: 'mem_2',
    name: 'Elena Rostova',
    email: 'elena.r@onelink.bio',
    role: 'Safety Admin',
    status: 'Active',
    auth: '2FA Enforced',
    initials: 'ER',
  },
  {
    id: 'mem_3',
    name: 'Marcus Thorne',
    email: 'm.thorne@onelink.bio',
    role: 'Content Editor',
    status: 'Active',
    auth: '2FA Enforced',
    initials: 'MT',
  },
  {
    id: 'mem_4',
    name: 'Sarah Chen',
    email: 's.chen@contractor.dev',
    role: 'Viewer / Auditor',
    status: 'Pending',
    statusDetail: 'Pending (Sent 2h ago)',
    auth: 'Pending Setup',
    initials: 'SC',
  },
];

const DEFAULT_BILLING_EVENTS: BillingEventItem[] = [
  {
    id: 'evt_3P92k84aLq91nmKz',
    type: 'invoice.payment_succeeded',
    tier: 'Creator Pro ($2.00)',
    amount: '$2.00',
    handle: '@crisarando',
    timestamp: '2 mins ago',
    status: 'Paid',
  },
  {
    id: 'evt_3P91x71bKz00lkQe',
    type: 'customer.subscription.created',
    tier: 'Enterprise Studio ($5.00)',
    amount: '$5.00',
    handle: '@hypergrowth_agency',
    timestamp: '18 mins ago',
    status: 'Active',
  },
  {
    id: 'evt_3P89a99mPy32kkPa',
    type: 'invoice.payment_succeeded',
    tier: 'Creator Pro ($2.00)',
    amount: '$2.00',
    handle: '@dev_daily',
    timestamp: '42 mins ago',
    status: 'Paid',
  },
  {
    id: 'evt_3P88z24wQc77ooPz',
    type: 'charge.refunded',
    tier: 'Pro Monthly ($2.00)',
    amount: '$2.00',
    handle: '@accidental_sub',
    timestamp: '1 hr ago',
    status: 'Refunded',
  },
  {
    id: 'evt_3P87m55kOp11zzQw',
    type: 'invoice.payment_succeeded',
    tier: 'Creator Pro ($2.00)',
    amount: '$2.00',
    handle: '@design_lead',
    timestamp: '3 hrs ago',
    status: 'Paid',
  },
];

@Injectable()
export class BillingService {
  private readonly logger = new Logger(BillingService.name);
  private stripe: Stripe | null = null;
  private readonly TEAM_CACHE_KEY = 'billing:team_members';
  private readonly EVENTS_CACHE_KEY = 'billing:events_ledger';

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    private readonly redisService: RedisService,
    private readonly emailService: EmailService,
  ) {
    const stripeKey = this.configService.get<string>('STRIPE_SECRET_KEY');
    if (stripeKey && stripeKey.trim().length > 0 && !stripeKey.includes('change_in_production')) {
      this.stripe = new Stripe(stripeKey, { apiVersion: '2025-02-24.acacia' as any });
      this.logger.log('Stripe client initialized in LIVE/TEST API mode');
    } else {
      this.logger.log('Stripe client operating in AUTOMATED SIMULATION MODE (instant checkout & mock ledger)');
    }
  }

  /**
   * Returns all active subscription plans from the database.
   */
  async getPlans() {
    const plans = await this.prisma.plan.findMany({
      where: { isActive: true },
      orderBy: { priceCents: 'asc' },
    });

    if (plans.length > 0) {
      return plans;
    }

    // Canonical fallback default plans if database is not seeded
    return Object.values(CANONICAL_PLANS).map((p) => ({
      id: p.id,
      code: p.code,
      name: p.name,
      priceCents: p.monthlyPriceCents,
      interval: 'MONTHLY',
      features: p.features,
    }));
  }

  /**
   * Retrieves the current user subscription with plan metadata.
   */
  async getUserSubscription(userId: string) {
    const subscription = await this.prisma.subscription.findFirst({
      where: { userId },
      include: { plan: true },
      orderBy: { createdAt: 'desc' },
    });

    if (subscription) {
      // Auto-downgrade check: if paid subscription has expired past currentPeriodEnd, downgrade to FREE
      if (
        subscription.plan?.code !== 'FREE' &&
        subscription.currentPeriodEnd &&
        new Date(subscription.currentPeriodEnd).getTime() < Date.now()
      ) {
        const freePlan = await this.prisma.plan.findUnique({
          where: { code: 'FREE' },
        });

        if (freePlan) {
          const downgraded = await this.prisma.subscription.update({
            where: { id: subscription.id },
            data: {
              planId: freePlan.id,
              currentPeriodEnd: null,
              status: 'ACTIVE',
            },
            include: { plan: true },
          });

          this.logger.log(
            `User ${userId} subscription ${subscription.id} expired on ${new Date(subscription.currentPeriodEnd).toISOString()} and was automatically downgraded to FREE plan.`,
          );

          return {
            ...downgraded,
            plan: freePlan,
          };
        }
      }

      return subscription;
    }

    // Default to free plan if none assigned yet
    const freePlan = await this.prisma.plan.findUnique({
      where: { code: 'FREE' },
    });

    return {
      id: 'sub_default_free',
      userId,
      planId: freePlan?.id || 'plan_free',
      status: 'ACTIVE',
      currentPeriodEnd: null,
      stripeCustomerId: null,
      stripeSubscriptionId: null,
      plan: freePlan || {
        id: 'plan_free',
        code: 'FREE',
        name: 'Free Plan',
        priceCents: 0,
        interval: 'MONTHLY',
        features: {
          maxLinks: 5,
          customDomains: false,
          removeBranding: false,
          analyticsRetentionDays: 7,
        },
      },
    };
  }

  private validateAppRedirectUrl(
    candidate: string | undefined,
    fallback: string,
    appUrl: string,
  ): string {
    if (!candidate || !candidate.trim()) {
      return fallback;
    }
    try {
      const parsed = new URL(candidate.trim());
      const base = new URL(appUrl);
      const isHttp = parsed.protocol === 'http:' || parsed.protocol === 'https:';
      const isSameOrigin = parsed.origin === base.origin;
      const isLocalDev =
        process.env.NODE_ENV !== 'production' &&
        (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1');
      if (isHttp && (isSameOrigin || isLocalDev)) {
        return parsed.toString();
      }
    } catch {
      // Invalid URL format rejected below
    }
    throw new BadRequestException('Invalid redirect URL origin');
  }

  private async evictUserProfileCache(userId: string): Promise<void> {
    if (!userId || typeof this.redisService?.del !== 'function' || !this.prisma.profile?.findUnique) {
      return;
    }
    try {
      const prof = await this.prisma.profile.findUnique({
        where: { userId },
        select: { username: true },
      });
      if (prof?.username) {
        const clean = prof.username.toLowerCase().trim();
        await Promise.all([
          this.redisService.del(`profile:${clean}`),
          this.redisService.del(`profile:username:${clean}`),
        ]);
      }
    } catch {
      // Cache eviction best-effort
    }
  }

  private async replaceActiveSubscription(params: {
    userId: string;
    planId: string;
    stripeCustomerId?: string | null;
    stripeSubscriptionId?: string | null;
    currentPeriodEnd?: Date | null;
    includePlan?: boolean;
  }) {
    const runSwitch = async (tx: any) => {
      if (tx.subscription?.updateMany) {
        await tx.subscription.updateMany({
          where: { userId: params.userId, status: 'ACTIVE' },
          data: { status: 'CANCELED' },
        });
      }
      return await tx.subscription.create({
        data: {
          userId: params.userId,
          planId: params.planId,
          status: 'ACTIVE',
          stripeCustomerId: params.stripeCustomerId ?? null,
          stripeSubscriptionId: params.stripeSubscriptionId ?? null,
          currentPeriodEnd: params.currentPeriodEnd ?? null,
        },
        ...(params.includePlan ? { include: { plan: true } } : {}),
      });
    };

    const created =
      typeof (this.prisma as any).$transaction === 'function'
        ? await (this.prisma as any).$transaction(async (tx: any) => runSwitch(tx))
        : await runSwitch(this.prisma);

    await this.evictUserProfileCache(params.userId);
    return created;
  }

  /**
   * Returns founder financial KPIs & revenue telemetry.
   * Dynamically aggregates active database subscriptions without synthetic baseline inflation.
   */
  async getFinancialMetrics() {
    let totalUsers = 0;
    let paidSubscriptions = 0;
    let mrr = 0;

    if (this.prisma.user?.count) {
      totalUsers = await this.prisma.user.count();
    }

    if (this.prisma.subscription?.count) {
      paidSubscriptions = await this.prisma.subscription.count({
        where: {
          status: 'ACTIVE',
          plan: { code: { in: ['PRO', 'ENTERPRISE'] } },
        },
      });
    }

    if (this.prisma.subscription?.findMany) {
      const activeSubs = await this.prisma.subscription.findMany({
        where: { status: 'ACTIVE' },
        include: { plan: true },
      });
      const sumMonthlyCents = activeSubs.reduce((acc, s) => {
        const cents = s.plan?.priceCents || 0;
        const monthlyCents = s.plan?.interval === 'YEARLY' ? cents / 12 : cents;
        return acc + monthlyCents;
      }, 0);
      mrr = Number((sumMonthlyCents / 100).toFixed(2));
    }

    const arr = Number((mrr * 12).toFixed(2));
    const arpu = paidSubscriptions > 0 ? Number((mrr / paidSubscriptions).toFixed(2)) : 0;

    return {
      mrr,
      mrrGrowthMoM: 0,
      netNewMrr: 0,
      arr,
      arrTarget: 250000.0,
      arrTargetProgress: Number(Math.min(100, (arr / 250000.0) * 100).toFixed(1)),
      paidSubscriptions,
      netChurn: 0,
      conversionRate: totalUsers > 0 ? Number(((paidSubscriptions / totalUsers) * 100).toFixed(1)) : 0,
      totalUsers,
      arpu,
      arpuGrowthQoQ: 0,
      ltvEst: Number((arpu * 28).toFixed(2)),
    };
  }

  /**
   * Creates a Stripe Checkout Session or executes an instant simulated upgrade.
   */
  async createCheckoutSession(
    userId: string,
    userEmail: string,
    dto: CreateCheckoutSessionDto,
  ) {
    const plan = await this.prisma.plan.findUnique({
      where: { code: dto.planCode },
    });

    if (!plan && dto.planCode !== 'FREE') {
      throw new NotFoundException(`Plan with code ${dto.planCode} not found`);
    }

    const appUrl = (
      this.configService.get<string>('FRONTEND_URL') ||
      this.configService.get<string>('NEXT_PUBLIC_APP_URL') ||
      'https://onelink-saas.vercel.app'
    ).replace(/\/+$/, '');
    let successUrl = this.validateAppRedirectUrl(
      dto.successUrl,
      `${appUrl}/studio/billing?success=true&plan=${dto.planCode}`,
      appUrl,
    );
    if (!successUrl.includes('session_id=')) {
      const sep = successUrl.includes('?') ? '&' : '?';
      successUrl = `${successUrl}${sep}session_id={CHECKOUT_SESSION_ID}`;
    }
    const cancelUrl = this.validateAppRedirectUrl(
      dto.cancelUrl,
      `${appUrl}/studio/billing?canceled=true`,
      appUrl,
    );

    // 1. Real Stripe Checkout Flow
    let stripePriceId: string | undefined = undefined;
    const isYearly = dto.interval === 'YEARLY';

    if (dto.planCode === 'PRO') {
      stripePriceId = isYearly
        ? this.configService.get<string>('STRIPE_PRICE_ID_CREATOR_PRO_YEARLY')
        : this.configService.get<string>('STRIPE_PRICE_ID_CREATOR_PRO_MONTHLY');
    } else if (dto.planCode === 'ENTERPRISE') {
      stripePriceId = isYearly
        ? this.configService.get<string>('STRIPE_PRICE_ID_ENTERPRISE_YEARLY')
        : this.configService.get<string>('STRIPE_PRICE_ID_ENTERPRISE_MONTHLY');
    }

    if (!stripePriceId && plan?.stripePriceId) {
      stripePriceId = plan.stripePriceId;
    }

    if (this.stripe && stripePriceId) {
      try {
        const session = await this.stripe.checkout.sessions.create({
          mode: 'subscription',
          customer_email: userEmail,
          line_items: [
            {
              price: stripePriceId,
              quantity: 1,
            },
          ],
          success_url: successUrl,
          cancel_url: cancelUrl,
          metadata: {
            userId,
            planCode: dto.planCode,
            interval: dto.interval || 'MONTHLY',
          },
        });

        return {
          url: session.url,
          simulated: false,
          sessionId: session.id,
        };
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        this.logger.error(`Stripe checkout creation failed: ${msg}`);
        if (
          process.env.NODE_ENV === 'production' &&
          process.env.ALLOW_STRIPE_SIMULATION !== 'true'
        ) {
          throw new BadRequestException(`Stripe checkout session creation failed: ${msg}`);
        }
        this.logger.warn(`Falling back to simulation mode (${msg}).`);
      }
    }

    if (
      process.env.NODE_ENV === 'production' &&
      process.env.ALLOW_STRIPE_SIMULATION !== 'true'
    ) {
      throw new BadRequestException('Payment gateway is not configured');
    }

    // 2. Automated Simulation Flow (Zero Friction)
    if (plan) {
      const nextPeriod = new Date();
      nextPeriod.setDate(nextPeriod.getDate() + (dto.interval === 'YEARLY' ? 365 : 30));

      await this.replaceActiveSubscription({
        userId,
        planId: plan.id,
        stripeCustomerId: `cus_sim_${crypto.randomBytes(4).toString('hex')}`,
        stripeSubscriptionId: `sub_sim_${crypto.randomBytes(4).toString('hex')}`,
        currentPeriodEnd: nextPeriod,
      });

      // Add a simulated event to the ledger
      await this.recordEvent({
        id: `evt_sim_${Math.random().toString(36).substring(2, 10)}`,
        type: 'invoice.payment_succeeded',
        tier: `${plan.name} ($${(plan.priceCents / 100).toFixed(2)})`,
        amount: `$${(plan.priceCents / 100).toFixed(2)}`,
        handle: userEmail.split('@')[0] ? `@${userEmail.split('@')[0]}` : '@creator',
        timestamp: 'Just now',
        status: 'Paid',
      });
    }

    return {
      url: successUrl,
      simulated: true,
      planCode: dto.planCode,
    };
  }

  /**
   * Creates a Customer Billing Portal session or returns simulated redirect.
   */
  async createPortalSession(userId: string, returnUrl?: string) {
    const appUrl = (
      this.configService.get<string>('FRONTEND_URL') ||
      this.configService.get<string>('NEXT_PUBLIC_APP_URL') ||
      'https://onelink-saas.vercel.app'
    ).replace(/\/+$/, '');
    const defaultReturnUrl = this.validateAppRedirectUrl(
      returnUrl,
      `${appUrl}/studio/billing`,
      appUrl,
    );

    const sub = await this.prisma.subscription.findFirst({
      where: { userId },
    });

    if (this.stripe && sub?.stripeCustomerId && !sub.stripeCustomerId.startsWith('cus_sim_')) {
      try {
        const portal = await this.stripe.billingPortal.sessions.create({
          customer: sub.stripeCustomerId,
          return_url: defaultReturnUrl,
        });
        return { url: portal.url, simulated: false };
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        this.logger.warn(`Stripe portal creation failed: ${msg}. Falling back to simulation.`);
      }
    }

    return {
      url: `${defaultReturnUrl}?portal=simulated`,
      simulated: true,
    };
  }

  /**
   * Retrieves official billing invoices and downloadable PDF tax receipts for the requesting user.
   */
  async getInvoices(userId: string): Promise<InvoiceRecordDto[]> {
    const sub = await this.prisma.subscription.findFirst({
      where: { userId },
      include: { plan: true },
      orderBy: { createdAt: 'desc' },
    });

    if (!sub || !sub.plan || sub.plan.code === 'FREE') {
      return [];
    }

    // 1. Fetch real Stripe invoices if live customer ID exists
    if (this.stripe && sub.stripeCustomerId && !sub.stripeCustomerId.startsWith('cus_sim_')) {
      try {
        const stripeInvoices = await this.stripe.invoices.list({
          customer: sub.stripeCustomerId,
          limit: 12,
        });

        if (stripeInvoices.data && stripeInvoices.data.length > 0) {
          return stripeInvoices.data.map((inv) => ({
            id: inv.id,
            number: inv.number || `INV-${inv.id.slice(-6).toUpperCase()}`,
            amountCents: inv.amount_paid,
            currency: (inv.currency || 'usd').toUpperCase(),
            status: inv.status || 'paid',
            date: new Date(inv.created * 1000).toISOString(),
            hostedInvoiceUrl: inv.hosted_invoice_url || null,
            pdfUrl: inv.invoice_pdf || null,
            planName: sub.plan?.name || 'OneLink Subscription',
          }));
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        this.logger.warn(`Stripe invoice retrieval notice: ${msg}. Serving active subscription invoice snapshot.`);
      }
    }

    // 2. Return official invoice snapshot for active paid subscription
    const invoiceDate = sub.createdAt ? new Date(sub.createdAt).toISOString() : new Date().toISOString();
    return [
      {
        id: `in_${sub.id.replace(/-/g, '').slice(0, 14)}`,
        number: `INV-${new Date(invoiceDate).getFullYear()}-001`,
        amountCents: sub.plan.priceCents,
        currency: 'USD',
        status: 'paid',
        date: invoiceDate,
        hostedInvoiceUrl: null,
        pdfUrl: null,
        planName: sub.plan.name,
      },
    ];
  }

  /**
   * Confirms a completed Stripe Checkout session and activates user subscription immediately in database.
   */
  async confirmCheckoutSession(userId: string, sessionId: string) {
    if (!sessionId) {
      throw new BadRequestException('Checkout session ID is required');
    }

    if (this.stripe) {
      try {
        const session = await this.stripe.checkout.sessions.retrieve(sessionId);
        if (session.metadata?.userId && session.metadata.userId !== userId) {
          throw new ForbiddenException('Checkout session does not belong to the authenticated user');
        }
        if (session.payment_status !== 'paid' && session.status !== 'complete') {
          throw new BadRequestException('Payment for checkout session is not completed or paid');
        }
        if (session.payment_status === 'paid' || session.status === 'complete') {
          const planCode = (session.metadata?.planCode as string) || 'PRO';
          const plan = await this.prisma.plan.findUnique({
            where: { code: planCode },
          });

          if (plan) {
            const nextPeriod = new Date();
            const isYearly = session.metadata?.interval === 'YEARLY';
            nextPeriod.setDate(nextPeriod.getDate() + (isYearly ? 365 : 30));

            const stripeSubId =
              typeof session.subscription === 'string'
                ? session.subscription
                : session.subscription?.id || `sub_stripe_${Date.now()}`;
            const stripeCustId =
              typeof session.customer === 'string'
                ? session.customer
                : session.customer?.id || null;

            const activeSub = await this.replaceActiveSubscription({
              userId,
              planId: plan.id,
              stripeCustomerId: stripeCustId,
              stripeSubscriptionId: stripeSubId,
              currentPeriodEnd: nextPeriod,
              includePlan: true,
            });

            await this.recordEvent({
              id: `evt_paid_${sessionId.slice(-8)}`,
              type: 'checkout.session.completed',
              tier: `${plan.name} ($${(plan.priceCents / 100).toFixed(2)})`,
              amount: `$${(plan.priceCents / 100).toFixed(2)}`,
              handle: `@creator`,
              timestamp: 'Just now',
              status: 'Paid',
            });

            return activeSub;
          }
        }
      } catch (err: unknown) {
        if (err instanceof ForbiddenException || err instanceof BadRequestException) {
          throw err;
        }
        const msg = err instanceof Error ? err.message : String(err);
        this.logger.error(`Error verifying checkout session ${sessionId}: ${msg}`);
        throw new BadRequestException(`Could not confirm checkout session: ${msg}`);
      }
    }

    return await this.getUserSubscription(userId);
  }

  /**
   * Handles Stripe Webhook events.
   */
  async handleWebhook(rawBody: string | Buffer, signature?: string) {
    const webhookSecret = this.configService.get<string>('STRIPE_WEBHOOK_SECRET');
    const isProd = process.env.NODE_ENV === 'production';
    let event: Stripe.Event | null = null;

    if (this.stripe) {
      if (!signature) {
        throw new BadRequestException('Missing stripe-signature header');
      }
      if (!webhookSecret) {
        if (isProd) {
          throw new BadRequestException('STRIPE_WEBHOOK_SECRET is not configured in production');
        }
      } else {
        try {
          event = this.stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : String(err);
          this.logger.error(`Webhook signature verification failed: ${msg}`);
          throw new BadRequestException(`Webhook signature verification failed`);
        }
      }
    }

    if (!event) {
      if (isProd) {
        throw new BadRequestException('Unverified webhook payload rejected in production');
      }
      try {
        event = typeof rawBody === 'string' ? JSON.parse(rawBody) : JSON.parse(rawBody.toString('utf8'));
      } catch {
        return { received: true, ignored: true };
      }
    }

    if (!event) return { received: true };

    this.logger.log(`Received Stripe webhook event: ${event.type} [${event.id}]`);

    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId = session.metadata?.userId;
        const planCode = session.metadata?.planCode;
        if (userId && planCode) {
          const plan = await this.prisma.plan.findUnique({ where: { code: planCode } });
          if (plan) {
            await this.replaceActiveSubscription({
              userId,
              planId: plan.id,
              stripeCustomerId: String(session.customer || ''),
              stripeSubscriptionId: String(session.subscription || ''),
            });
          }
        }
        break;
      }

      case 'invoice.payment_succeeded': {
        const invoice = event.data.object as Stripe.Invoice;
        const paidCents = invoice.amount_paid || 200;
        const tierLabel = paidCents >= 500 ? 'Enterprise Studio ($5.00)' : 'Creator Pro ($2.00)';
        await this.recordEvent({
          id: event.id,
          type: event.type,
          tier: tierLabel,
          amount: `$${(paidCents / 100).toFixed(2)}`,
          handle: '@creator',
          timestamp: 'Just now',
          status: 'Paid',
        });
        break;
      }

      case 'customer.subscription.deleted': {
        const sub = event.data.object as Stripe.Subscription;
        const target = this.prisma.subscription.findFirst
          ? await this.prisma.subscription.findFirst({
              where: { stripeSubscriptionId: sub.id },
              select: { userId: true },
            })
          : null;
        await this.prisma.subscription.updateMany({
          where: { stripeSubscriptionId: sub.id },
          data: { status: 'CANCELED' },
        });
        if (target?.userId) {
          await this.evictUserProfileCache(target.userId);
        }
        break;
      }
    }

    return { received: true };
  }

  /**
   * Retrieves live Stripe invoicing & webhook events ledger.
   */
  /**
   * Retrieves live Stripe invoicing & webhook events ledger.
   * Checks Redis cache first, falling back to PostgreSQL, and finally default events.
   */
  async getEventsLedger(): Promise<BillingEventItem[]> {
    const cached = await this.redisService.get<BillingEventItem[]>(this.EVENTS_CACHE_KEY);
    if (cached && cached.length > 0) {
      return cached;
    }

    if (this.prisma.billingEvent?.findMany) {
      const dbEvents = await this.prisma.billingEvent.findMany({
        take: 20,
        orderBy: { createdAt: 'desc' },
      });
      if (dbEvents.length > 0) {
        const mapped: BillingEventItem[] = dbEvents.map((e: any) => ({
          id: e.stripeEventId || e.id,
          type: e.type,
          tier: e.tier,
          amount: e.amount,
          handle: e.handle,
          timestamp: 'Recently',
          status: e.status as any,
        }));
        await this.redisService.set(this.EVENTS_CACHE_KEY, mapped, 86400);
        return mapped;
      }
    }

    return DEFAULT_BILLING_EVENTS;
  }

  /**
   * Records an event in PostgreSQL and updates the Redis cache.
   */
  private async recordEvent(item: BillingEventItem, userId?: string) {
    if (this.prisma.billingEvent?.create) {
      try {
        await this.prisma.billingEvent.create({
          data: {
            userId: userId || null,
            stripeEventId: item.id,
            type: item.type,
            tier: item.tier,
            amount: item.amount,
            handle: item.handle,
            status: item.status,
          },
        });
      } catch (err: unknown) {
        this.logger.warn(`Failed to persist billing event to database: ${err}`);
      }
    }

    const current = await this.getEventsLedger();
    const updated = [item, ...current.slice(0, 19)];
    await this.redisService.set(this.EVENTS_CACHE_KEY, updated, 86400);
  }

  /**
   * Retrieves team members & seat allocation for user workspace from PostgreSQL & Redis.
   */
  async getTeamMembers(userId?: string): Promise<{ members: TeamMemberItem[]; maxSeats: number; usedSeats: number }> {
    const cacheKey = userId ? `${this.TEAM_CACHE_KEY}:${userId}` : this.TEAM_CACHE_KEY;
    const cached = await this.redisService.get<TeamMemberItem[]>(cacheKey);

    if (cached && cached.length > 0) {
      if (!userId || !cached.some((m) => m.email === 'creator@onelink.bio')) {
        return {
          members: cached,
          maxSeats: 5,
          usedSeats: cached.length,
        };
      }
    }

    let members: TeamMemberItem[] = [];

    if (userId) {
      const user = await this.prisma.user.findUnique({ where: { id: userId } });
      const name = user?.name || user?.email?.split('@')[0] || 'Workspace Owner';
      const initials =
        name
          .split(' ')
          .map((n: string) => n[0])
          .join('')
          .substring(0, 2)
          .toUpperCase() || 'WO';

      const ownerItem: TeamMemberItem = {
        id: `mem_owner_${userId}`,
        name: `${name} (You)`,
        email: user?.email || 'owner@workspace.com',
        role: 'Platform Owner',
        status: 'Active',
        auth: '2FA Enforced',
        initials,
      };

      let dbMembers: TeamMemberItem[] = [];
      if (this.prisma.teamMember?.findMany) {
        const found = await this.prisma.teamMember.findMany({
          where: { ownerId: userId },
          orderBy: { createdAt: 'asc' },
        });

        dbMembers = found.map((m: any) => {
          const init =
            m.name
              .split(' ')
              .map((n: string) => n[0])
              .join('')
              .substring(0, 2)
              .toUpperCase() || 'TU';
          return {
            id: m.id,
            name: m.name,
            email: m.email,
            role: m.role,
            status: m.status as any,
            statusDetail: m.status === 'Active' ? 'Active Collaborator' : 'Pending (Invitation sent)',
            auth: m.status === 'Active' ? '2FA Enforced' : 'Pending Setup',
            initials: init,
          };
        });
      }

      members = [ownerItem, ...dbMembers];
      await this.redisService.set(cacheKey, members, 86400 * 30);
    } else {
      members = DEFAULT_TEAM_MEMBERS;
    }

    return {
      members,
      maxSeats: 5,
      usedSeats: members.length,
    };
  }

  /**
   * Invites a new team collaborator to workspace with database persistence and email dispatch.
   */
  async inviteTeamMember(
    userIdOrDto: string | InviteCollaboratorDto,
    dtoParam?: InviteCollaboratorDto,
  ) {
    const userId = typeof userIdOrDto === 'string' ? userIdOrDto : undefined;
    const dto = typeof userIdOrDto === 'string' ? dtoParam! : userIdOrDto;
    const targetEmail = dto.email.toLowerCase().trim();
    const cacheKey = userId ? `${this.TEAM_CACHE_KEY}:${userId}` : this.TEAM_CACHE_KEY;
    const { members, maxSeats } = await this.getTeamMembers(userId);

    const validRoles = ['Admin', 'Safety Admin', 'Content Editor', 'Viewer'];
    if (!validRoles.includes(dto.role)) {
      throw new BadRequestException(
        `Invalid role: ${dto.role}. Permitted roles: ${validRoles.join(', ')}`,
      );
    }

    if (members.length >= maxSeats) {
      throw new BadRequestException(
        `Workspace seat quota reached (${members.length}/${maxSeats} seats used). Upgrade to Enterprise Studio for more seats.`,
      );
    }

    if (members.some((m) => m.email.toLowerCase() === targetEmail)) {
      throw new BadRequestException(`A collaborator with email ${dto.email} already exists in this workspace`);
    }

    let ownerName = 'Workspace Owner';
    let ownerUsername = 'owner';
    let ownerProfileId: string | null = null;
    let ownerAvatarUrl: string | null = null;
    let ownerPlan = 'FREE';

    if (userId) {
      const ownerUser = await this.prisma.user.findUnique({
        where: { id: userId },
        include: {
          profile: true,
          subscriptions: {
            where: { status: 'ACTIVE' },
            include: { plan: true },
            take: 1,
          },
        },
      });
      if (ownerUser) {
        if (ownerUser.email.toLowerCase().trim() === targetEmail) {
          throw new BadRequestException(
            'Cannot invite the workspace owner as a collaborator to their own workspace.',
          );
        }
        const ownerFeatures = (ownerUser.subscriptions?.[0]?.plan?.features as Record<string, any>) || {};
        const allowsTeam =
          Number(ownerFeatures.teamSeats || ownerFeatures.teamMembers || 0) > 1 ||
          ownerUser.role === 'OWNER' ||
          ownerUser.role === 'SUPER_ADMIN';
        if (!allowsTeam) {
          throw new ForbiddenException(
            'Workspace collaboration is only available on the Enterprise Studio plan.',
          );
        }
        ownerName = ownerUser.name || ownerUser.email.split('@')[0];
        ownerUsername = ownerUser.profile?.username || 'owner';
        ownerProfileId = ownerUser.profile?.id || null;
        ownerAvatarUrl = ownerUser.profile?.avatarUrl || null;
        ownerPlan = ownerUser.subscriptions?.[0]?.plan?.code || 'FREE';
      }
    }

    const initials = dto.name
      .split(' ')
      .map((part) => part[0])
      .join('')
      .substring(0, 2)
      .toUpperCase();

    // 1. Persist to PostgreSQL team_members
    let memberId = `mem_${Date.now()}`;
    if (userId && this.prisma.teamMember?.create) {
      const saved = await this.prisma.teamMember.create({
        data: {
          ownerId: userId,
          name: dto.name,
          email: dto.email.toLowerCase().trim(),
          role: dto.role,
          status: 'Pending',
        },
      });
      memberId = saved.id;
    }

    const newMember: TeamMemberItem = {
      id: memberId,
      name: dto.name,
      email: dto.email.toLowerCase().trim(),
      role: dto.role,
      status: 'Pending',
      statusDetail: 'Pending (Sent just now)',
      auth: 'Pending Setup',
      initials: initials || 'TU',
    };

    const updated = [...members, newMember];
    await this.redisService.set(cacheKey, updated, 86400 * 30);

    // 2. Index invitation in database & cache
    const userInvitesKey = `billing:user_invites:${dto.email.toLowerCase().trim()}`;
    const existingInvites = (await this.redisService.get<any[]>(userInvitesKey)) || [];
    const newInvite = {
      id: newMember.id,
      ownerUserId: userId,
      ownerName,
      ownerUsername,
      ownerProfileId,
      ownerAvatarUrl,
      ownerPlan,
      role: dto.role,
      email: dto.email.toLowerCase().trim(),
      name: dto.name,
      status: 'Pending',
      statusDetail: 'Pending (Invitation received)',
      createdAt: new Date().toISOString(),
    };

    const inviteToken = crypto.randomBytes(24).toString('hex');
    if (userId && this.prisma.teamInvitation?.create) {
      await this.prisma.teamInvitation.create({
        data: {
          ownerId: userId,
          email: dto.email.toLowerCase().trim(),
          name: dto.name,
          role: dto.role,
          token: inviteToken,
          status: 'Pending',
          expiresAt: new Date(Date.now() + 86400 * 1000 * 7),
        },
      });
    }

    const updatedInvites = [...existingInvites.filter((inv) => inv.id !== newMember.id), newInvite];
    await this.redisService.set(userInvitesKey, updatedInvites, 86400 * 30);

    // 3. Dispatch real email via MailHog (SMTP port 1025)
    const frontendUrl =
      this.configService.get<string>('NEXT_PUBLIC_APP_URL') ||
      this.configService.get<string>('FRONTEND_URL') ||
      'http://localhost:3000';
    this.emailService
      .sendTeamInvitation({
        to: dto.email.toLowerCase().trim(),
        inviteeName: dto.name,
        inviterName: ownerName,
        inviterUsername: ownerUsername,
        workspacePlan: ownerPlan,
        role: dto.role,
        actionUrl: `${frontendUrl}/invite/${inviteToken}`,
      })
      .catch((err) => {
        this.logger.warn(`Background email dispatch failed: ${err?.message}`);
      });

    return {
      success: true,
      inviteToken,
      member: newMember,
      members: updated,
      usedSeats: updated.length,
      maxSeats,
    };
  }

  /**
   * Retrieves all workspaces where the current user is an invitee or collaborator.
   */
  async getUserCollaborations(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { email: true },
    });
    if (!user?.email) return [];
    const userEmail = user.email.toLowerCase().trim();

    if (this.prisma.teamMember?.findMany) {
      const dbMembers = await this.prisma.teamMember.findMany({
        where: {
          OR: [
            { email: userEmail },
            { userId: userId },
          ],
        },
        include: {
          owner: {
            include: {
              profile: true,
              subscriptions: {
                where: { status: 'ACTIVE' },
                include: { plan: true },
                take: 1,
              },
            },
          },
        },
      });

      if (dbMembers.length > 0) {
        return dbMembers.map((m) => ({
          id: m.id,
          ownerUserId: m.ownerId,
          ownerName: m.owner?.name || m.owner?.email?.split('@')[0] || 'Workspace Owner',
          ownerUsername: m.owner?.profile?.username || 'owner',
          ownerProfileId: m.owner?.profile?.id || null,
          ownerAvatarUrl: m.owner?.profile?.avatarUrl || null,
          ownerPlan: m.owner?.subscriptions?.[0]?.plan?.code || 'ENTERPRISE',
          role: m.role,
          email: m.email,
          name: m.name,
          status: m.status,
          statusDetail: m.status === 'Active' ? 'Active Collaborator' : 'Pending (Invitation received)',
          createdAt: m.createdAt ? new Date(m.createdAt).toISOString() : new Date().toISOString(),
        }));
      }
    }

    const userInvitesKey = `billing:user_invites:${userEmail}`;
    const invites = (await this.redisService.get<any[]>(userInvitesKey)) || [];
    return invites;
  }

  /**
   * Accepts an invitation to collaborate on an Enterprise workspace.
   * Uses PostgreSQL `teamMember` as the primary source of truth so acceptance
   * remains reliable even if the Redis invite cache expires or restarts.
   */
  async acceptCollaboration(userId: string, memberId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { email: true, name: true },
    });
    if (!user?.email) throw new NotFoundException('User not found');

    const userEmail = user.email.toLowerCase().trim();
    const userInvitesKey = `billing:user_invites:${userEmail}`;
    const invites = (await this.redisService.get<any[]>(userInvitesKey)) || [];
    let targetInvite = invites.find((inv) => inv.id === memberId);

    const dbMember = this.prisma.teamMember?.findUnique
      ? await this.prisma.teamMember.findUnique({
          where: { id: memberId },
          include: {
            owner: {
              include: {
                profile: true,
                subscriptions: {
                  where: { status: 'ACTIVE' },
                  include: { plan: true },
                  take: 1,
                },
              },
            },
          },
        })
      : null;

    if (dbMember) {
      if (dbMember.email.toLowerCase().trim() !== userEmail && dbMember.userId !== userId) {
        throw new ForbiddenException('This invitation belongs to a different email address.');
      }
      await this.prisma.teamMember.update({
        where: { id: memberId },
        data: { status: 'Active', userId },
      });

      targetInvite = {
        id: dbMember.id,
        ownerUserId: dbMember.ownerId,
        ownerName: dbMember.owner?.name || dbMember.owner?.email?.split('@')[0] || 'Workspace Owner',
        ownerUsername: dbMember.owner?.profile?.username || 'owner',
        ownerProfileId: dbMember.owner?.profile?.id || null,
        ownerAvatarUrl: dbMember.owner?.profile?.avatarUrl || null,
        ownerPlan: dbMember.owner?.subscriptions?.[0]?.plan?.code || 'ENTERPRISE',
        role: dbMember.role,
        email: dbMember.email,
        name: dbMember.name,
        status: 'Active',
        statusDetail: 'Active (2FA Enforced)',
      };
    } else if (!targetInvite) {
      throw new NotFoundException('Invitation not found or has been revoked');
    } else {
      targetInvite.status = 'Active';
      targetInvite.statusDetail = 'Active (2FA Enforced)';
      if (this.prisma.teamMember?.updateMany) {
        await this.prisma.teamMember.updateMany({
          where: {
            email: userEmail,
            ...(targetInvite.ownerUserId ? { ownerId: targetInvite.ownerUserId } : {}),
          },
          data: { status: 'Active', userId },
        });
      }
    }

    const updatedInvites = [
      ...invites.filter((inv) => inv.id !== memberId),
      targetInvite,
    ];
    await this.redisService.set(userInvitesKey, updatedInvites, 86400 * 30);

    if (targetInvite.ownerUserId) {
      const ownerTeamKey = `${this.TEAM_CACHE_KEY}:${targetInvite.ownerUserId}`;
      const ownerMembers = (await this.redisService.get<TeamMemberItem[]>(ownerTeamKey)) || [];
      const updatedOwnerMembers = ownerMembers.map((m) => {
        if (m.id === memberId || m.email.toLowerCase() === userEmail) {
          return {
            ...m,
            status: 'Active' as const,
            statusDetail: 'Active Collaborator',
            auth: '2FA Enforced',
          };
        }
        return m;
      });
      await this.redisService.set(ownerTeamKey, updatedOwnerMembers, 86400 * 30);
    }

    return { success: true, collaboration: targetInvite };
  }

  /**
   * Declines an invitation to collaborate on a workspace.
   */
  async declineCollaboration(userId: string, memberId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { email: true },
    });
    if (!user?.email) throw new NotFoundException('User not found');

    const userEmail = user.email.toLowerCase().trim();
    const userInvitesKey = `billing:user_invites:${userEmail}`;
    const invites = (await this.redisService.get<any[]>(userInvitesKey)) || [];
    const targetInvite = invites.find((inv) => inv.id === memberId);

    const dbMember = this.prisma.teamMember?.findUnique
      ? await this.prisma.teamMember.findUnique({ where: { id: memberId } })
      : null;

    if (!dbMember && !targetInvite) {
      throw new NotFoundException('Invitation not found or already removed');
    }

    if (dbMember && dbMember.email.toLowerCase().trim() !== userEmail) {
      throw new ForbiddenException('You cannot decline an invitation belonging to another user.');
    }

    const ownerUserId = dbMember?.ownerId || targetInvite?.ownerUserId;

    const updatedInvites = invites.filter((inv) => inv.id !== memberId);
    await this.redisService.set(userInvitesKey, updatedInvites, 86400 * 30);

    if (this.prisma.teamMember?.deleteMany) {
      await this.prisma.teamMember.deleteMany({
        where: {
          OR: [
            { id: memberId, email: userEmail },
            ...(ownerUserId ? [{ ownerId: ownerUserId, email: userEmail }] : []),
          ],
        },
      });
    }

    if (ownerUserId) {
      const ownerTeamKey = `${this.TEAM_CACHE_KEY}:${ownerUserId}`;
      const ownerMembers = (await this.redisService.get<TeamMemberItem[]>(ownerTeamKey)) || [];
      const updatedOwnerMembers = ownerMembers.filter(
        (m) => m.id !== memberId && m.email.toLowerCase() !== userEmail,
      );
      await this.redisService.set(ownerTeamKey, updatedOwnerMembers, 86400 * 30);
    }

    return { success: true };
  }

  /**
   * Allows an accepted collaborator to voluntarily leave/quit a workspace.
   */
  async leaveCollaboration(userId: string, memberId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { email: true },
    });
    if (!user?.email) throw new NotFoundException('User not found');

    const userEmail = user.email.toLowerCase().trim();
    const userInvitesKey = `billing:user_invites:${userEmail}`;
    const invites = (await this.redisService.get<any[]>(userInvitesKey)) || [];
    const targetInvite = invites.find((inv) => inv.id === memberId);

    let ownerUserId = targetInvite?.ownerUserId;
    let dbMember: { ownerId: string } | null = null;
    if (this.prisma.teamMember?.findFirst) {
      dbMember = await this.prisma.teamMember.findFirst({
        where: {
          AND: [
            { id: memberId },
            {
              OR: [{ userId }, { email: userEmail }],
            },
          ],
        },
      });
      if (!ownerUserId && dbMember) {
        ownerUserId = dbMember.ownerId;
      }
    }

    if (!targetInvite && !dbMember) {
      throw new NotFoundException('Workspace collaboration not found or not owned by user');
    }

    const updatedInvites = invites.filter((inv) => inv.id !== memberId);
    await this.redisService.set(userInvitesKey, updatedInvites, 86400 * 30);

    if (this.prisma.teamMember?.deleteMany) {
      await this.prisma.teamMember.deleteMany({
        where: {
          AND: [
            { id: memberId },
            {
              OR: [{ userId }, { email: userEmail }],
            },
          ],
        },
      });
    }

    if (ownerUserId) {
      const ownerTeamKey = `${this.TEAM_CACHE_KEY}:${ownerUserId}`;
      const ownerMembers = (await this.redisService.get<TeamMemberItem[]>(ownerTeamKey)) || [];
      const updatedOwnerMembers = ownerMembers.filter(
        (m) => m.id !== memberId && m.email.toLowerCase() !== userEmail,
      );
      await this.redisService.set(ownerTeamKey, updatedOwnerMembers, 86400 * 30);
    }

    return { success: true, message: 'You have left the workspace.' };
  }

  /**
   * Updates a collaborator's role according to hierarchical permission rules.
   */
  async updateTeamMemberRole(
    requestingUserId: string,
    memberId: string,
    newRole: string,
  ) {
    const validRoles = ['Admin', 'Safety Admin', 'Content Editor', 'Viewer'];
    if (!validRoles.includes(newRole)) {
      throw new BadRequestException(
        `Invalid role: ${newRole}. Permitted roles: ${validRoles.join(', ')}`,
      );
    }

    const ROLE_RANK: Record<string, number> = {
      'Platform Owner': 5,
      Admin: 4,
      'Safety Admin': 3,
      'Content Editor': 2,
      Viewer: 1,
    };

    // Find in DB
    const memberRecord = this.prisma.teamMember
      ? await this.prisma.teamMember.findUnique({ where: { id: memberId } })
      : null;

    let ownerId = memberRecord?.ownerId || requestingUserId;
    let currentRole = memberRecord?.role || 'Viewer';
    let memberEmail = memberRecord?.email?.toLowerCase().trim();

    if (!memberRecord) {
      // Fallback: check Redis cache
      const cacheKey = `${this.TEAM_CACHE_KEY}:${requestingUserId}`;
      const cached = (await this.redisService.get<TeamMemberItem[]>(cacheKey)) || [];
      const cachedMem = cached.find((m) => m.id === memberId);
      if (cachedMem) {
        currentRole = cachedMem.role;
        memberEmail = cachedMem.email.toLowerCase().trim();
      } else {
        throw new NotFoundException(`Team member with ID ${memberId} not found`);
      }
    }

    if (currentRole === 'Platform Owner') {
      throw new ForbiddenException('The Platform Owner role cannot be modified or demoted.');
    }

    // Check authority: Owner has rank 5, can assign any valid role
    const isOwner = requestingUserId === ownerId;
    if (!isOwner) {
      // Check if requester is an Admin in this workspace
      const requesterMembership = this.prisma.teamMember
        ? await this.prisma.teamMember.findFirst({
            where: { ownerId, userId: requestingUserId },
          })
        : null;

      if (!requesterMembership || requesterMembership.role !== 'Admin') {
        throw new ForbiddenException(
          'Only the workspace owner or an authorized Admin can manage collaborator roles.',
        );
      }

      // Admins can only manage roles strictly lower than Admin
      if (ROLE_RANK[currentRole] >= ROLE_RANK['Admin']) {
        throw new ForbiddenException(
          'Admins can only adjust roles for lower tiers (Content Editor, Viewer).',
        );
      }
      if (ROLE_RANK[newRole] >= ROLE_RANK['Admin']) {
        throw new ForbiddenException(
          'Admins cannot promote collaborators to Admin or Owner level.',
        );
      }
    }

    // 1. Update in PostgreSQL
    if (this.prisma.teamMember?.update) {
      await this.prisma.teamMember.update({
        where: { id: memberId },
        data: { role: newRole },
      });
    }

    // 2. Update Redis team cache
    const cacheKey = `${this.TEAM_CACHE_KEY}:${ownerId}`;
    const { members, maxSeats } = await this.getTeamMembers(ownerId);
    const updatedMembers = members.map((m) =>
      m.id === memberId ? { ...m, role: newRole } : m,
    );
    await this.redisService.set(cacheKey, updatedMembers, 86400 * 30);

    // 3. Update pending invite if any
    if (memberEmail) {
      const userInvitesKey = `billing:user_invites:${memberEmail}`;
      const existingInvites = (await this.redisService.get<any[]>(userInvitesKey)) || [];
      const updatedInvites = existingInvites.map((inv) =>
        inv.id === memberId ? { ...inv, role: newRole } : inv,
      );
      await this.redisService.set(userInvitesKey, updatedInvites, 86400 * 30);
    }

    return {
      success: true,
      member: updatedMembers.find((m) => m.id === memberId),
      members: updatedMembers,
      usedSeats: updatedMembers.length,
      maxSeats,
    };
  }

  /**
   * Revokes a team collaborator's access in PostgreSQL and Redis.
   */
  async revokeTeamMember(userIdOrMemberId: string, memberIdParam?: string) {
    const userId = memberIdParam ? userIdOrMemberId : undefined;
    const memberId = memberIdParam ? memberIdParam : userIdOrMemberId;
    const cacheKey = userId ? `${this.TEAM_CACHE_KEY}:${userId}` : this.TEAM_CACHE_KEY;
    const { members, maxSeats } = await this.getTeamMembers(userId);

    const revoked = members.find((m) => m.id === memberId);
    if (revoked && revoked.role === 'Platform Owner') {
      throw new ForbiddenException('Cannot revoke the workspace owner.');
    }

    const updated = members.filter((m) => m.id !== memberId);
    await this.redisService.set(cacheKey, updated, 86400 * 30);

    if (this.prisma.teamMember?.deleteMany && revoked) {
      await this.prisma.teamMember.deleteMany({
        where: {
          email: revoked.email.toLowerCase().trim(),
          ...(userId ? { ownerId: userId } : {}),
        },
      });
    }

    if (revoked) {
      const userInvitesKey = `billing:user_invites:${revoked.email.toLowerCase().trim()}`;
      const existingInvites = (await this.redisService.get<any[]>(userInvitesKey)) || [];
      const updatedInvites = existingInvites.filter((inv) => inv.id !== memberId);
      await this.redisService.set(userInvitesKey, updatedInvites, 86400 * 30);
    }

    return {
      success: true,
      members: updated,
      usedSeats: updated.length,
      maxSeats,
    };
  }


  /**
   * Resends invitation email with action link to a pending collaborator.
   */
  async resendInvitation(userId: string, memberId: string) {
    const { members } = await this.getTeamMembers(userId);
    const member = members.find((m) => m.id === memberId);
    if (!member) {
      throw new NotFoundException('Collaborator not found');
    }

    const ownerUser = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        profile: true,
        subscriptions: { where: { status: 'ACTIVE' }, include: { plan: true }, take: 1 },
      },
    });

    const ownerName = ownerUser?.name || ownerUser?.email.split('@')[0] || 'Workspace Owner';
    const ownerUsername = ownerUser?.profile?.username || 'owner';
    const ownerPlan = ownerUser?.subscriptions?.[0]?.plan?.code || 'FREE';

    const appUrl = (process.env.FRONTEND_URL || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000').replace(/\/+$/, '');
    const pendingInvite = (this.prisma as any).teamInvitation?.findFirst
      ? await (this.prisma as any).teamInvitation.findFirst({
          where: { ownerId: userId, email: member.email.toLowerCase().trim(), status: 'Pending' },
          orderBy: { createdAt: 'desc' },
        })
      : null;
    const actionUrl = pendingInvite?.token
      ? `${appUrl}/invite/${pendingInvite.token}`
      : `${appUrl}/studio/billing?accept=${member.id}`;

    await this.emailService.sendTeamInvitation({
      to: member.email,
      inviteeName: member.name,
      inviterName: ownerName,
      inviterUsername: ownerUsername,
      workspacePlan: ownerPlan,
      role: member.role,
      actionUrl,
    });

    return { success: true, message: `Invitation email resent to ${member.email}` };
  }

  async getInvitationByToken(token: string) {
    const cleanToken = token?.trim();
    if (!cleanToken) {
      throw new BadRequestException('Invitation token is required');
    }

    const inv = await (this.prisma as any).teamInvitation?.findUnique?.({
      where: { token: cleanToken },
      include: {
        owner: {
          select: {
            name: true,
            profile: { select: { username: true } },
          },
        },
      },
    });
    if (!inv) {
      throw new NotFoundException('Workspace invitation not found');
    }

    return {
      ownerName: inv.owner?.name || 'Workspace Owner',
      ownerUsername: inv.owner?.profile?.username || 'owner',
      inviteeName: inv.name,
      role: inv.role,
      status: inv.status,
      expired: new Date(inv.expiresAt).getTime() <= Date.now(),
      expiresAt: inv.expiresAt,
    };
  }

  async acceptInvitationByToken(token: string, userId: string) {
    const cleanToken = token?.trim();
    if (!cleanToken) {
      throw new BadRequestException('Invitation token is required');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true },
    });
    if (!user?.email) {
      throw new NotFoundException('User account not found');
    }
    const userEmail = user.email.toLowerCase().trim();

    const inv = await (this.prisma as any).teamInvitation?.findUnique?.({
      where: { token: cleanToken },
    });
    if (!inv) {
      throw new NotFoundException('Workspace invitation not found');
    }
    if (inv.email.toLowerCase().trim() !== userEmail) {
      throw new ForbiddenException('This invitation was sent to a different email address');
    }
    if (inv.status !== 'Pending') {
      throw new BadRequestException(`Invitation is already ${inv.status.toLowerCase()}`);
    }
    if (new Date(inv.expiresAt).getTime() <= Date.now()) {
      throw new BadRequestException('This workspace invitation has expired');
    }

    await (this.prisma as any).teamInvitation.update({
      where: { id: inv.id },
      data: { status: 'Accepted' },
    });

    if (this.prisma.teamMember?.findFirst) {
      const member = await this.prisma.teamMember.findFirst({
        where: { ownerId: inv.ownerId, email: userEmail },
      });
      if (member) {
        await this.prisma.teamMember.update({
          where: { id: member.id },
          data: { status: 'Active', userId },
        });
      } else if (this.prisma.teamMember?.create) {
        await this.prisma.teamMember.create({
          data: {
            ownerId: inv.ownerId,
            userId,
            name: inv.name,
            email: userEmail,
            role: inv.role,
            status: 'Active',
          },
        });
      }
    }

    if (typeof this.redisService?.del === 'function') {
      await Promise.all([
        this.redisService.del(`${this.TEAM_CACHE_KEY}:${inv.ownerId}`),
        this.redisService.del(`billing:user_invites:${userEmail}`),
      ]).catch(() => {});
    }

    return {
      success: true,
      ownerId: inv.ownerId,
      role: inv.role,
    };
  }
}
