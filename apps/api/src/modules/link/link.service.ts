import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { SecurityFlagStatus, LinkType, Prisma, Role } from '@repo/prisma';
import { RedisService } from '../../infrastructure/cache/redis.service';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { SentinelAiService } from '../sentinel-ai/sentinel-ai.service';
import { ProfileAccessService, CollaboratorPermissionLevel } from '../../common/services/profile-access.service';
import {
  BulkLinkActionDto,
  CreateLinkDto,
  ReorderItemDto,
  UpdateLinkDto,
} from './dto/link.dto';
import {
  evaluateSmartRouting,
  HubConfig,
  isValidWebUrl,
  SmartRoutingRule,
} from '@repo/shared';
import {
  assertSafePublicUrl,
  fetchUrlMetadata,
  UrlMetadataResult,
} from './url-metadata.util';

const LINK_STUDIO_SELECT = {
  id: true,
  profileId: true,
  title: true,
  url: true,
  content: true,
  type: true,
  position: true,
  thumbnailUrl: true,
  isActive: true,
  clickCount: true,
  startsAt: true,
  expiresAt: true,
  isPasswordProtected: true,
  isAgeRestricted: true,
  badge: true,
  isFeatured: true,
  category: true,
  tags: true,
  colSpan: true,
  routingRules: true,
  hubSlug: true,
  hubConfig: true,
  healthStatus: true,
  healthStatusCode: true,
  healthLatencyMs: true,
  healthCheckedAt: true,
  createdAt: true,
  updatedAt: true,
} as const;

@Injectable()
export class LinkService {
  private readonly logger = new Logger(LinkService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly sentinelAi: SentinelAiService,
    private readonly redis: RedisService,
    private readonly profileAccess: ProfileAccessService,
  ) {}

  private slugifyHubSlug(raw: string): string {
    const cleaned = raw
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 72);
    return cleaned || 'hub';
  }

  private async ensureUniqueHubSlug(
    profileId: string,
    candidate: string,
    wasExplicit: boolean,
    excludeLinkId?: string,
  ): Promise<string> {
    const base = this.slugifyHubSlug(candidate);
    let slug = base;
    for (let suffix = 2; suffix <= 20; suffix++) {
      const collision = await this.prisma.link.findFirst({
        where: {
          profileId,
          hubSlug: slug,
          ...(excludeLinkId ? { NOT: { id: excludeLinkId } } : {}),
        },
        select: { id: true },
      });
      if (!collision) return slug;
      if (wasExplicit) {
        throw new BadRequestException(`HUB slug "${slug}" is already in use on this profile.`);
      }
      slug = `${base.slice(0, 74)}-${suffix}`;
    }
    throw new BadRequestException('Could not allocate a unique HUB slug.');
  }

  private async validateRoutingAndHubConfig(
    effectiveType: LinkType,
    routingRules: SmartRoutingRule[] | null | undefined,
    hubConfig: HubConfig | null | undefined,
    userId: string,
    clientIp: string | undefined,
    features: Record<string, any>,
    planCode: string | undefined,
    isPrivileged: boolean,
  ): Promise<void> {
    if (!isPrivileged) {
      if (effectiveType === LinkType.HUB) {
        const allowHub = Boolean(features.hubLandings) || planCode === 'ENTERPRISE';
        if (!allowHub) {
          throw new ForbiddenException(
            'HUB Micro-Landings are only available on the Enterprise Studio plan.',
          );
        }
      }

      if (routingRules && routingRules.length > 0) {
        const maxRoutingRules =
          typeof features.maxRoutingRules === 'number'
            ? features.maxRoutingRules
            : planCode === 'ENTERPRISE'
              ? 12
              : planCode === 'PRO'
                ? 2
                : 0;
        if (routingRules.length > maxRoutingRules) {
          throw new ForbiddenException(
            maxRoutingRules === 0
              ? 'Smart Conditional Routing requires Creator Pro (up to 2 rules) or Enterprise Studio (up to 12 rules).'
              : `Your plan allows up to ${maxRoutingRules} smart routing rule(s). Upgrade to Enterprise Studio for up to 12 rules.`,
          );
        }
      }
    }

    if (routingRules && routingRules.length > 0) {
      for (const rule of routingRules) {
        await this.validateOutboundUrl(rule.destinationUrl, userId, clientIp);
      }
    }

    if (effectiveType === LinkType.HUB && hubConfig) {
      for (const sub of hubConfig.subLinks || []) {
        await this.validateOutboundUrl(sub.url, userId, clientIp);
      }
      if (hubConfig.youtubeUrl) {
        await this.validateOutboundUrl(hubConfig.youtubeUrl, userId, clientIp);
      }
    }
  }

  private normalizeOutboundUrl(rawUrl: string): string {
    const trimmed = rawUrl.trim();
    if (!trimmed || trimmed === '#') return trimmed;
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    return `https://${trimmed}`;
  }

  /**
   * Invalidates cached public profile in Redis.
   */
  private async invalidateProfileCache(username?: string) {
    if (username) {
      await this.redis.del(`profile:${username.toLowerCase().trim()}`);
    }
  }

  /**
   * Verifies that the requesting user owns the targeted profile or is an authorized collaborator/admin.
   */
  async verifyProfileOwnership(
    profileId: string,
    userId: string,
    role?: string,
    requiredLevel: CollaboratorPermissionLevel = 'EDITOR',
  ) {
    return await this.profileAccess.verifyProfileAccess(profileId, userId, role, requiredLevel);
  }

  /**
   * Centralized outbound URL inspection through Sentinel AI engine.
   */
  private async validateOutboundUrl(
    url: string | null | undefined,
    userId: string,
    clientIp?: string,
  ): Promise<void> {
    if (!url || url === '#') {
      return;
    }

    if (!isValidWebUrl(url)) {
      throw new BadRequestException(
        'Invalid destination URL format. A valid domain or web link is required (e.g., https://example.com). Plain text is not allowed.',
      );
    }

    const normalizedUrl =
      url.startsWith('http://') || url.startsWith('https://') ? url : `https://${url}`;

    const evaluation = await this.sentinelAi.evaluateUrl(normalizedUrl);

    if (evaluation.action === 'BLOCK_IMMEDIATE') {
      await this.sentinelAi.recordSecurityFlag({
        userId,
        submittedUrl: url,
        riskScore: evaluation.riskScore,
        threatType: evaluation.threatType!,
        aiConfidence: evaluation.aiConfidence,
        ipAddress: clientIp,
        status: SecurityFlagStatus.BLOCKED_AUTO,
        resolutionNotes: `Auto-blocked by Sentinel AI: ${evaluation.signals.join('; ')}`,
      });

      throw new BadRequestException({
        statusCode: 400,
        error: 'Malicious Link Detected',
        message: 'The submitted URL was blocked by OneLink Sentinel AI.',
        threatType: evaluation.threatType,
        riskScore: evaluation.riskScore,
        signals: evaluation.signals,
      });
    }

    if (evaluation.action === 'FLAG_FOR_REVIEW') {
      await this.sentinelAi.recordSecurityFlag({
        userId,
        submittedUrl: url,
        riskScore: evaluation.riskScore,
        threatType: evaluation.threatType!,
        aiConfidence: evaluation.aiConfidence,
        ipAddress: clientIp,
        status: SecurityFlagStatus.PENDING_REVIEW,
        resolutionNotes: `Flagged for Super Admin review: ${evaluation.signals.join('; ')}`,
      });
    }
  }

  /**
   * Creates a new link or header item with real-time Sentinel AI inspection and hashed PIN protection.
   */
  async createLink(
    profileId: string,
    userId: string,
    dto: CreateLinkDto,
    clientIp?: string,
    role?: string,
  ) {
    const profile = await this.verifyProfileOwnership(profileId, userId, role, 'EDITOR');

    // 1. Sentinel AI URL safety validation
    const isOutbound =
      dto.type === LinkType.LINK ||
      dto.type === LinkType.DONATION ||
      dto.type === LinkType.EMBED ||
      !dto.type;
    if (isOutbound) {
      if (!dto.url || !dto.url.trim()) {
        throw new BadRequestException('A valid destination URL is required for links, embeds, and donation blocks.');
      }
      await this.validateOutboundUrl(dto.url, userId, clientIp);
    }

    // 2. Enforce subscription benefit quotas & feature gates (using workspace owner's subscription)
    const ownerSubscription = await this.prisma.subscription.findFirst({
      where: { userId: profile.userId, status: 'ACTIVE' },
      include: { plan: true },
      orderBy: { createdAt: 'desc' },
    });
    const features = (ownerSubscription?.plan?.features as Record<string, any>) || {
      maxLinks: 5,
      scheduledLinks: false,
      passwordProtection: false,
      ageRestriction: false,
    };
    const ownerPlanCode = (ownerSubscription?.plan as { code?: string } | undefined)?.code;

    const isPrivileged = role === Role.OWNER || role === Role.SUPER_ADMIN;

    const effectiveTypePre = dto.type || LinkType.LINK;
    await this.validateRoutingAndHubConfig(
      effectiveTypePre,
      dto.routingRules,
      dto.hubConfig,
      userId,
      clientIp,
      features,
      ownerPlanCode,
      isPrivileged,
    );

    if (!isPrivileged) {
      if ((dto.startsAt || dto.expiresAt) && !features.scheduledLinks) {
        throw new ForbiddenException(
          'Link scheduling is only available on Creator Pro and Enterprise Studio plans.',
        );
      }
      if (dto.isPasswordProtected && !features.passwordProtection) {
        throw new ForbiddenException(
          'PIN / Password protection is an Enterprise Studio plan feature.',
        );
      }
      if (dto.isAgeRestricted && !features.ageRestriction) {
        throw new ForbiddenException(
          'Age verification restriction is an Enterprise Studio plan feature.',
        );
      }

      const maxLinks = features.maxLinks ?? 5;
      if (
        dto.type === LinkType.LINK ||
        dto.type === LinkType.DONATION ||
        dto.type === LinkType.EMBED ||
        !dto.type
      ) {
        const currentCount = await this.prisma.link.count({
          where: { profileId, type: { in: [LinkType.LINK, LinkType.DONATION, LinkType.EMBED] } },
        });
        if (currentCount >= maxLinks) {
          throw new BadRequestException(
            `Plan limit reached (${currentCount}/${maxLinks} links). Upgrade to Creator Pro for unlimited links.`,
          );
        }
      }
    }

    // 3. Compute next position index for the profile
    const lastItem = await this.prisma.link.findFirst({
      where: { profileId },
      orderBy: { position: 'desc' },
      select: { position: true },
    });
    const position = lastItem ? lastItem.position + 1 : 0;

    // 4. Secure password hashing for PIN-protected links
    let hashedPassword: string | null = null;
    if (dto.isPasswordProtected && dto.password && dto.password.trim().length > 0) {
      hashedPassword = await bcrypt.hash(dto.password.trim(), 10);
    }

    const effectiveType = dto.type || LinkType.LINK;
    const isOutboundBlock =
      effectiveType === LinkType.LINK ||
      effectiveType === LinkType.DONATION ||
      effectiveType === LinkType.EMBED;
    const normalizedUrl =
      effectiveType === LinkType.NOTE
        ? null
        : isOutboundBlock && dto.url
          ? this.normalizeOutboundUrl(dto.url)
          : dto.url;
    const normalizedContent =
      effectiveType === LinkType.NOTE
        ? (dto.content ?? (dto.url && dto.url !== '#' ? dto.url : null))
        : dto.content;

    let resolvedHubSlug: string | null = null;
    if (effectiveType === LinkType.HUB) {
      const explicitSlug = dto.hubSlug?.trim();
      resolvedHubSlug = await this.ensureUniqueHubSlug(
        profileId,
        explicitSlug || dto.title,
        Boolean(explicitSlug),
      );
    }

    // 5. Persist link to PostgreSQL
    const created = await this.prisma.link.create({
      data: {
        profileId,
        title: dto.title,
        url: effectiveType === LinkType.HUB ? null : normalizedUrl,
        content: normalizedContent,
        type: effectiveType,
        thumbnailUrl: dto.thumbnailUrl,
        isActive: dto.isActive !== undefined ? dto.isActive : true,
        position,
        startsAt: dto.startsAt ? new Date(dto.startsAt) : null,
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
        isPasswordProtected: Boolean(dto.isPasswordProtected),
        password: hashedPassword,
        isAgeRestricted: Boolean(dto.isAgeRestricted),
        badge: dto.badge || null,
        isFeatured: Boolean(dto.isFeatured),
        category: dto.category?.trim() || null,
        tags: dto.tags ?? [],
        colSpan: dto.colSpan === 2 ? 2 : 1,
        routingRules:
          dto.routingRules && dto.routingRules.length > 0
            ? (dto.routingRules as unknown as object)
            : undefined,
        hubSlug: resolvedHubSlug,
        hubConfig:
          effectiveType === LinkType.HUB && dto.hubConfig
            ? (dto.hubConfig as unknown as object)
            : undefined,
      },
      select: LINK_STUDIO_SELECT,
    });

    await this.invalidateProfileCache(profile.username);
    return {
      ...created,
      clickCount: Number(created.clickCount),
    };
  }

  /**
   * Retrieves all links for a profile sorted by ascending position.
   * Requires authenticated viewer/collaborator access and strips password hashes.
   */
  async getLinksByProfile(profileId: string, userId: string, role?: string) {
    await this.verifyProfileOwnership(profileId, userId, role, 'VIEWER');

    const links = await this.prisma.link.findMany({
      where: { profileId },
      orderBy: { position: 'asc' },
      select: LINK_STUDIO_SELECT,
    });

    return links.map((l) => ({ ...l, clickCount: Number(l.clickCount) }));
  }

  /**
   * Updates an existing link with Sentinel AI re-validation on URL changes.
   */
  async updateLink(
    linkId: string,
    profileId: string,
    userId: string,
    dto: UpdateLinkDto,
    clientIp?: string,
    role?: string,
  ) {
    const profile = await this.verifyProfileOwnership(profileId, userId, role, 'EDITOR');

    const existing = await this.prisma.link.findFirst({
      where: { id: linkId, profileId },
    });

    if (!existing) {
      throw new NotFoundException(`Link with ID ${linkId} not found in profile ${profileId}`);
    }

    // Feature gates check on update
    const ownerSubscription = await this.prisma.subscription.findFirst({
      where: { userId: profile.userId, status: 'ACTIVE' },
      include: { plan: true },
      orderBy: { createdAt: 'desc' },
    });
    const features = (ownerSubscription?.plan?.features as Record<string, any>) || {
      maxLinks: 5,
      scheduledLinks: false,
      passwordProtection: false,
      ageRestriction: false,
    };
    const ownerPlanCode = (ownerSubscription?.plan as { code?: string } | undefined)?.code;

    const isPrivileged = role === Role.OWNER || role === Role.SUPER_ADMIN;

    const effectiveTypeCheck = dto.type || existing.type || LinkType.LINK;
    await this.validateRoutingAndHubConfig(
      effectiveTypeCheck,
      dto.routingRules,
      dto.hubConfig,
      userId,
      clientIp,
      features,
      ownerPlanCode,
      isPrivileged,
    );

    if (!isPrivileged) {
      if (
        (dto.startsAt !== undefined || dto.expiresAt !== undefined) &&
        (dto.startsAt || dto.expiresAt) &&
        !features.scheduledLinks
      ) {
        throw new ForbiddenException(
          'Link scheduling is only available on Creator Pro and Enterprise Studio plans.',
        );
      }
      if (dto.isPasswordProtected && !features.passwordProtection) {
        throw new ForbiddenException(
          'PIN / Password protection is an Enterprise Studio plan feature.',
        );
      }
      if (dto.isAgeRestricted && !features.ageRestriction) {
        throw new ForbiddenException(
          'Age verification restriction is an Enterprise Studio plan feature.',
        );
      }
    }

    // If target URL or block type transitions into an outbound block, re-evaluate through Sentinel AI
    const effectiveType = dto.type || existing.type || LinkType.LINK;
    const isOutbound =
      effectiveType === LinkType.LINK ||
      effectiveType === LinkType.DONATION ||
      effectiveType === LinkType.EMBED;
    const transitionedFromNonOutbound =
      isOutbound &&
      (existing.type === LinkType.HEADER ||
        existing.type === LinkType.DIVIDER ||
        existing.type === LinkType.NOTE);
    const candidateUrl = dto.url !== undefined ? dto.url : existing.url;

    if (isOutbound && (dto.url !== undefined || transitionedFromNonOutbound)) {
      if (!candidateUrl || !candidateUrl.trim()) {
        throw new BadRequestException('A valid destination URL is required for links, embeds, and donation blocks.');
      }
      if (dto.url !== existing.url || transitionedFromNonOutbound) {
        await this.validateOutboundUrl(candidateUrl, userId, clientIp);
      }
    }

    // Secure password hashing for updated PIN-protected links (preserve existing hash when omitted/blank unless PIN is turned off)
    let hashedPassword: string | null | undefined = undefined;
    if (dto.isPasswordProtected === false) {
      hashedPassword = null;
    } else if (dto.password && dto.password.trim().length > 0) {
      hashedPassword = await bcrypt.hash(dto.password.trim(), 10);
    }

    const normalizedUrl =
      effectiveType === LinkType.NOTE
        ? null
        : dto.url && isOutbound
          ? this.normalizeOutboundUrl(dto.url)
          : dto.url;
    const normalizedContent =
      effectiveType === LinkType.NOTE && dto.content === undefined && typeof dto.url === 'string' && dto.url !== '#'
        ? dto.url
        : dto.content;

    let resolvedHubSlug: string | null | undefined = undefined;
    if (effectiveType === LinkType.HUB) {
      if (dto.hubSlug !== undefined && dto.hubSlug !== null && dto.hubSlug.trim()) {
        resolvedHubSlug = await this.ensureUniqueHubSlug(
          profileId,
          dto.hubSlug,
          true,
          linkId,
        );
      } else if (!(existing as { hubSlug?: string | null }).hubSlug) {
        resolvedHubSlug = await this.ensureUniqueHubSlug(
          profileId,
          dto.title || existing.title,
          false,
          linkId,
        );
      }
    } else if (dto.type !== undefined) {
      resolvedHubSlug = null;
    }

    const updated = await this.prisma.link.update({
      where: { id: linkId },
      data: {
        title: dto.title,
        url: effectiveType === LinkType.HUB ? null : normalizedUrl,
        content: normalizedContent,
        type: dto.type,
        thumbnailUrl: dto.thumbnailUrl,
        isActive: dto.isActive,
        startsAt: dto.startsAt !== undefined ? (dto.startsAt ? new Date(dto.startsAt) : null) : undefined,
        expiresAt: dto.expiresAt !== undefined ? (dto.expiresAt ? new Date(dto.expiresAt) : null) : undefined,
        isPasswordProtected: dto.isPasswordProtected,
        password: hashedPassword,
        isAgeRestricted: dto.isAgeRestricted,
        badge: dto.badge !== undefined ? dto.badge : undefined,
        isFeatured: dto.isFeatured,
        category: dto.category !== undefined ? (dto.category?.trim() || null) : undefined,
        tags: dto.tags !== undefined ? dto.tags : undefined,
        colSpan: dto.colSpan !== undefined ? (dto.colSpan === 2 ? 2 : 1) : undefined,
        routingRules:
          dto.routingRules !== undefined
            ? dto.routingRules && dto.routingRules.length > 0
              ? (dto.routingRules as unknown as Prisma.InputJsonValue)
              : Prisma.DbNull
            : undefined,
        hubSlug: resolvedHubSlug,
        hubConfig:
          effectiveType !== LinkType.HUB
            ? dto.type !== undefined
              ? Prisma.DbNull
              : undefined
            : dto.hubConfig !== undefined
              ? dto.hubConfig
                ? (dto.hubConfig as unknown as Prisma.InputJsonValue)
                : Prisma.DbNull
              : undefined,
      },
      select: LINK_STUDIO_SELECT,
    });

    await this.invalidateProfileCache(profile.username);
    return {
      ...updated,
      clickCount: Number(updated.clickCount),
    };
  }

  /**
   * Validates PIN/password for a protected link using cryptographic comparison and returns destination URL.
   */
  async unlockLink(linkId: string, passwordAttempt: string) {
    const link = await this.prisma.link.findUnique({
      where: { id: linkId },
      select: {
        id: true,
        url: true,
        isPasswordProtected: true,
        password: true,
        isActive: true,
        startsAt: true,
        expiresAt: true,
        profile: {
          select: {
            isPublished: true,
            user: {
              select: {
                isBanned: true,
              },
            },
          },
        },
      },
    });

    if (
      !link ||
      !link.isActive ||
      (link.profile && (!link.profile.isPublished || link.profile.user?.isBanned))
    ) {
      throw new NotFoundException('Link not found or currently inactive');
    }

    const now = new Date();
    if (link.startsAt && new Date(link.startsAt) > now) {
      throw new ForbiddenException('This link is scheduled and not yet active');
    }
    if (link.expiresAt && new Date(link.expiresAt) <= now) {
      throw new ForbiddenException('This link has expired');
    }

    if (!link.isPasswordProtected) {
      return { success: true, url: link.url };
    }

    if (link.password) {
      const isBcrypt = link.password.startsWith('$2a$') || link.password.startsWith('$2b$');
      const matches = isBcrypt
        ? await bcrypt.compare(passwordAttempt.trim(), link.password)
        : link.password.trim() === passwordAttempt.trim();

      if (matches) {
        return { success: true, url: link.url };
      }
    }

    throw new BadRequestException('Incorrect access PIN or password');
  }

  /**
   * Deletes a link and compacts remaining positions.
   */
  async deleteLink(linkId: string, profileId: string, userId: string, role?: string) {
    const profile = await this.verifyProfileOwnership(profileId, userId, role, 'EDITOR');

    const existing = await this.prisma.link.findFirst({
      where: { id: linkId, profileId },
    });

    if (!existing) {
      throw new NotFoundException(`Link with ID ${linkId} not found`);
    }

    await this.prisma.link.delete({
      where: { id: linkId },
    });

    // Compact remaining positions
    const remaining = await this.prisma.link.findMany({
      where: { profileId },
      orderBy: { position: 'asc' },
      select: { id: true },
    });

    if (remaining.length > 0) {
      await this.prisma.$transaction(
        remaining.map((link, idx) =>
          this.prisma.link.update({
            where: { id: link.id },
            data: { position: idx },
          }),
        ),
      );
    }

    await this.invalidateProfileCache(profile.username);
    return { success: true, deletedId: linkId };
  }

  /**
   * Executes atomic reordering of links in an interactive transaction.
   */
  async reorderLinks(
    profileId: string,
    items: ReorderItemDto[],
    userId: string,
    role?: string,
  ) {
    const profile = await this.verifyProfileOwnership(profileId, userId, role, 'EDITOR');

    const results = await this.prisma.$transaction(
      items.map((item) =>
        this.prisma.link.updateMany({
          where: { id: item.id, profileId },
          data: { position: item.position },
        }),
      ),
    );

    await this.invalidateProfileCache(profile.username);
    return results;
  }

  /**
   * Executes strictly profile-scoped bulk actions (`ACTIVATE`, `PAUSE`, `DELETE`).
   */
  async bulkAction(
    profileId: string,
    userId: string,
    dto: BulkLinkActionDto,
    role?: string,
  ) {
    const profile = await this.verifyProfileOwnership(profileId, userId, role, 'EDITOR');
    const uniqueIds = Array.from(new Set(dto.linkIds));

    let affectedCount = 0;
    if (dto.action === 'ACTIVATE' || dto.action === 'PAUSE') {
      const res = await this.prisma.link.updateMany({
        where: { id: { in: uniqueIds }, profileId },
        data: { isActive: dto.action === 'ACTIVATE' },
      });
      affectedCount = res.count;
    } else if (dto.action === 'DELETE') {
      const res = await this.prisma.link.deleteMany({
        where: { id: { in: uniqueIds }, profileId },
      });
      affectedCount = res.count;

      const remaining = await this.prisma.link.findMany({
        where: { profileId },
        orderBy: { position: 'asc' },
        select: { id: true },
      });
      if (remaining.length > 0) {
        await this.prisma.$transaction(
          remaining.map((link, idx) =>
            this.prisma.link.update({
              where: { id: link.id },
              data: { position: idx },
            }),
          ),
        );
      }
    }

    await this.invalidateProfileCache(profile.username);
    return {
      success: true,
      action: dto.action,
      affectedCount,
    };
  }

  /**
   * Probes outbound links for reachability & latency with strict SSRF IP validation (Enterprise Studio feature).
   */
  async runHealthCheck(
    profileId: string,
    userId: string,
    linkIds?: string[],
    role?: string,
  ) {
    const profile = await this.verifyProfileOwnership(profileId, userId, role, 'EDITOR');
    const isPrivileged = role === Role.OWNER || role === Role.SUPER_ADMIN;

    if (!isPrivileged) {
      const ownerSubscription = await this.prisma.subscription.findFirst({
        where: { userId: profile.userId, status: 'ACTIVE' },
        include: { plan: true },
        orderBy: { createdAt: 'desc' },
      });
      const features = (ownerSubscription?.plan?.features as Record<string, any>) || {};
      const planCode = (ownerSubscription?.plan as { code?: string } | undefined)?.code;
      if (!features.linkHealthMonitor && planCode !== 'ENTERPRISE') {
        throw new ForbiddenException(
          'Link Health Monitor is only available on the Enterprise Studio plan.',
        );
      }
    }

    const targets = await this.prisma.link.findMany({
      where: {
        profileId,
        type: { in: [LinkType.LINK, LinkType.DONATION, LinkType.EMBED] },
        ...(linkIds && linkIds.length > 0 ? { id: { in: linkIds } } : {}),
      },
      orderBy: { position: 'asc' },
      take: 25,
      select: {
        id: true,
        title: true,
        url: true,
      },
    });

    const results: Array<{
      id: string;
      status: 'healthy' | 'redirect' | 'broken' | 'timeout';
      statusCode: number | null;
      latencyMs: number;
    }> = [];

    for (const item of targets) {
      if (!item.url || !item.url.trim()) continue;
      let status: 'healthy' | 'redirect' | 'broken' | 'timeout' = 'broken';
      let statusCode: number | null = null;
      let latencyMs = 0;

      try {
        const safeUrl = await assertSafePublicUrl(item.url);
        const started = Date.now();
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 4500);
        try {
          let response = await fetch(safeUrl.toString(), {
            method: 'HEAD',
            redirect: 'manual',
            signal: controller.signal,
            headers: { 'User-Agent': 'OneLink-HealthCheck/1.0' },
          });
          if (response.status === 405 || response.status === 501) {
            response = await fetch(safeUrl.toString(), {
              method: 'GET',
              redirect: 'manual',
              signal: controller.signal,
              headers: { 'User-Agent': 'OneLink-HealthCheck/1.0' },
            });
          }
          latencyMs = Math.max(1, Date.now() - started);
          statusCode = response.status;
          if (statusCode >= 200 && statusCode < 300) status = 'healthy';
          else if (statusCode >= 300 && statusCode < 400) status = 'redirect';
          else status = 'broken';
        } finally {
          clearTimeout(timer);
        }
      } catch (err: unknown) {
        if (err instanceof Error && err.name === 'AbortError') {
          status = 'timeout';
        } else {
          status = 'broken';
        }
      }

      const checkedAt = new Date();
      await this.prisma.link.update({
        where: { id: item.id },
        data: {
          healthStatus: status,
          healthStatusCode: statusCode,
          healthLatencyMs: latencyMs,
          healthCheckedAt: checkedAt,
        },
      });

      results.push({ id: item.id, status, statusCode, latencyMs });
    }

    await this.invalidateProfileCache(profile.username);
    return {
      checkedCount: results.length,
      results,
    };
  }

  private detectVisitorDeviceAndOs(ua?: string | null): {
    device: 'mobile' | 'desktop' | 'tablet';
    os: 'iOS' | 'Android' | 'Windows' | 'macOS' | 'Linux' | undefined;
  } {
    if (!ua) return { device: 'desktop', os: undefined };
    const u = ua.toLowerCase();
    const device = /ipad|tablet|(android(?!.*mobile))/i.test(u)
      ? 'tablet'
      : /mobi|iphone|ipod|android|blackberry|opera mini|iemobile/i.test(u)
        ? 'mobile'
        : 'desktop';

    let os: 'iOS' | 'Android' | 'Windows' | 'macOS' | 'Linux' | undefined;
    if (/iphone|ipad|ipod/i.test(u)) os = 'iOS';
    else if (/android/i.test(u)) os = 'Android';
    else if (/windows/i.test(u)) os = 'Windows';
    else if (/mac os|macintosh/i.test(u)) os = 'macOS';
    else if (/linux/i.test(u)) os = 'Linux';

    return { device, os };
  }

  /**
   * Resolves conditional smart routing target for a public non-PIN link based on visitor geo/language/UA headers.
   */
  async resolveSmartRoute(
    linkId: string,
    headers: Record<string, string | string[] | undefined>,
    overrides?: { country?: string; lang?: string; device?: string; os?: string },
  ) {
    const link = await this.prisma.link.findUnique({
      where: { id: linkId },
      select: {
        id: true,
        url: true,
        type: true,
        isActive: true,
        startsAt: true,
        expiresAt: true,
        isPasswordProtected: true,
        routingRules: true,
        profile: {
          select: {
            username: true,
            isPublished: true,
            user: { select: { isBanned: true } },
          },
        },
      },
    });

    if (
      !link ||
      !link.isActive ||
      !link.profile ||
      !link.profile.isPublished ||
      link.profile.user?.isBanned
    ) {
      throw new NotFoundException('Link not found or currently inactive');
    }

    const now = new Date();
    if (link.startsAt && new Date(link.startsAt) > now) {
      throw new ForbiddenException('This link is scheduled and not yet active');
    }
    if (link.expiresAt && new Date(link.expiresAt) <= now) {
      throw new ForbiddenException('This link has expired');
    }

    if (link.isPasswordProtected) {
      return {
        requiresPin: true,
        username: link.profile.username,
        destinationUrl: null,
        matchedRuleId: null,
        matchedRuleLabel: null,
      };
    }

    const readHdr = (key: string): string | undefined => {
      const val = headers[key.toLowerCase()];
      return Array.isArray(val) ? val[0] : val;
    };

    const ua = readHdr('user-agent');
    const parsedUa = this.detectVisitorDeviceAndOs(ua);
    const rules = Array.isArray(link.routingRules)
      ? (link.routingRules as unknown as SmartRoutingRule[])
      : [];
    const fallbackUrl = link.url || `/${link.profile.username}`;
    const evaluated = evaluateSmartRouting(rules, fallbackUrl, {
      country: overrides?.country || readHdr('cf-ipcountry') || readHdr('x-vercel-ip-country'),
      acceptLanguage: readHdr('accept-language'),
      language: overrides?.lang,
      device: overrides?.device || parsedUa.device,
      os: overrides?.os || parsedUa.os,
    });

    return {
      requiresPin: false,
      username: link.profile.username,
      destinationUrl: evaluated.destinationUrl,
      matchedRuleId: evaluated.matchedRule?.id ?? null,
      matchedRuleLabel: evaluated.matchedRule?.label ?? null,
    };
  }

  /**
   * Fetches OpenGraph title, description, and thumbnail image with strict SSRF protection.
   */
  async extractMetadata(url: string): Promise<UrlMetadataResult> {
    try {
      return await fetchUrlMetadata(url);
    } catch (err: unknown) {
      if (err instanceof BadRequestException) throw err;
      this.logger.debug(`Metadata extraction skipped for ${url}: ${err instanceof Error ? err.message : err}`);
      return { title: null, description: null, imageUrl: null };
    }
  }
}
