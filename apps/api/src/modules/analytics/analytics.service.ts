import { Injectable, Logger } from '@nestjs/common';
import * as crypto from 'crypto';
import { LinkType, Role } from '@repo/prisma';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { ProfileAccessService } from '../../common/services/profile-access.service';
import {
  TrackClickDto,
  TrackPageViewDto,
  ProfileAnalyticsResponse,
  TimeSeriesPoint,
  HeatmapDayPoint,
  HourlyActivityPoint,
  LinkPerformanceMetric,
  CategorizedMetric,
} from './dto/analytics.dto';

@Injectable()
export class AnalyticsService {
  private readonly logger = new Logger(AnalyticsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly profileAccess: ProfileAccessService,
  ) {}

  /**
   * Parses basic device, browser, and OS from User-Agent string
   */
  private parseUserAgent(ua?: string): { device: string; browser: string; os: string } {
    if (!ua) {
      return { device: 'desktop', browser: 'Other', os: 'Other' };
    }

    const u = ua.toLowerCase();

    // Device classification
    let device = 'desktop';
    if (u.includes('ipad') || u.includes('tablet') || (u.includes('android') && !u.includes('mobile'))) {
      device = 'tablet';
    } else if (u.includes('mobile') || u.includes('iphone') || u.includes('ipod') || u.includes('android')) {
      device = 'mobile';
    }

    // OS classification
    let os = 'Other';
    if (u.includes('iphone') || u.includes('ipad') || u.includes('ios')) {
      os = 'iOS';
    } else if (u.includes('android')) {
      os = 'Android';
    } else if (u.includes('macintosh') || u.includes('mac os x')) {
      os = 'macOS';
    } else if (u.includes('windows')) {
      os = 'Windows';
    } else if (u.includes('linux')) {
      os = 'Linux';
    }

    // Browser classification
    let browser = 'Other';
    if (u.includes('edg/') || u.includes('edge/')) {
      browser = 'Edge';
    } else if (u.includes('chrome') && !u.includes('edg/')) {
      browser = 'Chrome';
    } else if (u.includes('safari') && !u.includes('chrome')) {
      browser = 'Safari';
    } else if (u.includes('firefox')) {
      browser = 'Firefox';
    } else if (u.includes('opr/') || u.includes('opera/')) {
      browser = 'Opera';
    }

    return { device, browser, os };
  }

  /**
   * Hashes an IP address with SHA-256 for GDPR/privacy compliance
   */
  private hashIp(ip?: string): string | undefined {
    if (!ip) return undefined;
    const salt =
      process.env.ANALYTICS_IP_SALT || process.env.JWT_SECRET || 'onelink-ip-salt';
    const utcDay = new Date().toISOString().slice(0, 10);
    return crypto
      .createHash('sha256')
      .update(`${salt}:${utcDay}:${ip.trim()}`)
      .digest('hex');
  }

  /**
   * Categorizes a raw referrer URL into recognized platforms
   */
  private categorizeReferrer(referrer?: string | null): string {
    if (!referrer || referrer.trim() === '' || referrer === '#') {
      return 'Direct';
    }

    const r = referrer.toLowerCase();
    if (r.includes('instagram.com') || r.includes('ig.me')) return 'Instagram';
    if (r.includes('tiktok.com')) return 'TikTok';
    if (r.includes('youtube.com') || r.includes('youtu.be')) return 'YouTube';
    if (r.includes('twitter.com') || r.includes('t.co') || r.includes('x.com')) return 'X / Twitter';
    if (r.includes('linkedin.com')) return 'LinkedIn';
    if (r.includes('google.com') || r.includes('google.')) return 'Google';
    if (r.includes('facebook.com') || r.includes('fb.com')) return 'Facebook';
    if (r.includes('threads.net')) return 'Threads';
    if (r.includes('substack.com')) return 'Substack';

    return 'Other Sites';
  }

  /**
   * Records a link click event and atomically increments click_count
   * after verifying the link belongs to the specified profile and is active.
   */
  async recordClick(
    dto: TrackClickDto,
    clientIp?: string,
    userAgent?: string,
    country?: string,
  ): Promise<void> {
    const { device, browser, os } = this.parseUserAgent(userAgent);
    const ipHash = this.hashIp(clientIp);

    try {
      const targetLink = this.prisma.link.findFirst
        ? await this.prisma.link.findFirst({
            where: { id: dto.linkId, profileId: dto.profileId, isActive: true },
            select: { id: true },
          })
        : { id: dto.linkId };

      if (!targetLink) {
        return;
      }

      await this.prisma.$transaction([
        this.prisma.clickEvent.create({
          data: {
            linkId: dto.linkId,
            profileId: dto.profileId,
            referrer: dto.referrer,
            device,
            browser,
            os,
            country,
            ipHash,
          },
        }),
        this.prisma.link.update({
          where: { id: dto.linkId },
          data: { clickCount: { increment: 1 } },
        }),
      ]);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logger.warn(`Failed to record click event: ${msg}`);
    }
  }

  /**
   * Records an anonymous profile page view event
   */
  async recordPageView(
    dto: TrackPageViewDto,
    clientIp?: string,
    userAgent?: string,
    country?: string,
  ): Promise<void> {
    const { device, browser, os } = this.parseUserAgent(userAgent);
    const ipHash = this.hashIp(clientIp);

    try {
      await this.prisma.pageView.create({
        data: {
          profileId: dto.profileId,
          referrer: dto.referrer,
          device,
          browser,
          os,
          country,
          ipHash,
        },
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logger.warn(`Failed to record page view event: ${msg}`);
    }
  }

  /**
   * Verifies profile ownership or administrative/collaborator authority (read-only access allows VIEWER).
   */
  async verifyOwnership(profileId: string, userId: string, role?: string) {
    return await this.profileAccess.verifyProfileAccess(profileId, userId, role, 'VIEWER');
  }

  /**
   * Aggregates analytics metrics for a given profile over a day range (default: 30 days).
   * Enforces upper bounds (1..365) and respects the profile owner's plan retention window.
   */
  async getProfileAnalytics(
    profileId: string,
    requestedDays = 30,
    requesterRole?: string,
  ): Promise<ProfileAnalyticsResponse> {
    let maxRetentionDays = 365;

    const isPrivileged = requesterRole === Role.OWNER || requesterRole === Role.SUPER_ADMIN;
    if (!isPrivileged && this.prisma.subscription?.findFirst) {
      const profile = await this.prisma.profile.findUnique({
        where: { id: profileId },
        select: { userId: true },
      });
      if (profile?.userId) {
        const sub = await this.prisma.subscription.findFirst({
          where: { userId: profile.userId, status: 'ACTIVE' },
          include: { plan: true },
          orderBy: { createdAt: 'desc' },
        });
        const features = sub?.plan?.features as Record<string, any> | undefined;
        maxRetentionDays =
          typeof features?.analyticsRetentionDays === 'number'
            ? features.analyticsRetentionDays
            : 7;
      }
    }

    const days = Math.min(maxRetentionDays, Math.min(365, Math.max(1, requestedDays)));
    const heatmapUnlocked = isPrivileged || maxRetentionDays >= 90;
    const heatmapVisibleDays = isPrivileged ? 90 : Math.min(90, maxRetentionDays);
    const now = new Date();
    const currentStart = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
    const previousStart = new Date(now.getTime() - days * 2 * 24 * 60 * 60 * 1000);
    const heatmapStart = new Date(now.getTime() - (heatmapVisibleDays - 1) * 24 * 60 * 60 * 1000);
    heatmapStart.setUTCHours(0, 0, 0, 0);

    const canAggregateInSql =
      typeof (this.prisma as any).$queryRaw === 'function' &&
      typeof (this.prisma.pageView as any)?.groupBy === 'function' &&
      typeof (this.prisma.clickEvent as any)?.groupBy === 'function';

    const dateMap = new Map<string, { views: number; clicks: number }>();
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const key = d.toISOString().split('T')[0];
      dateMap.set(key, { views: 0, clicks: 0 });
    }

    const heatmapMap = new Map<string, { views: number; clicks: number }>();
    for (let i = 89; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const key = d.toISOString().split('T')[0];
      heatmapMap.set(key, { views: 0, clicks: 0 });
    }

    const hourlyBuckets: Array<{ views: number; clicks: number }> = Array.from(
      { length: 24 },
      () => ({ views: 0, clicks: 0 }),
    );

    let currentViews = 0;
    let previousViews = 0;
    let currentClicks = 0;
    let previousClicks = 0;
    let links: Array<{
      id: string;
      title: string;
      url: string | null;
      clickCount: bigint | number;
      isActive: boolean;
      type: LinkType;
    }> = [];
    const clickMap = new Map<string, number>();
    const sourceCount = new Map<string, number>();
    const deviceCount = new Map<string, number>();
    const osCount = new Map<string, number>();
    const countryCount = new Map<string, number>();
    let totalTrackedViews = 0;
    let totalGeoViews = 0;

    if (canAggregateInSql) {
      const [
        curViewsCount,
        prevViewsCount,
        curClicksCount,
        prevClicksCount,
        profileLinks,
        dailyViewsRows,
        dailyClicksRows,
        heatmapViewsRows,
        heatmapClicksRows,
        hourlyViewsRows,
        hourlyClicksRows,
        clicksByLinkRows,
        referrerGroups,
        deviceGroups,
        osGroups,
        countryGroups,
      ] = await Promise.all([
        this.prisma.pageView.count({
          where: { profileId, timestamp: { gte: currentStart } },
        }),
        this.prisma.pageView.count({
          where: { profileId, timestamp: { gte: previousStart, lt: currentStart } },
        }),
        this.prisma.clickEvent.count({
          where: { profileId, timestamp: { gte: currentStart } },
        }),
        this.prisma.clickEvent.count({
          where: { profileId, timestamp: { gte: previousStart, lt: currentStart } },
        }),
        this.prisma.link.findMany({
          where: { profileId },
          select: { id: true, title: true, url: true, clickCount: true, isActive: true, type: true },
        }),
        (this.prisma as any).$queryRaw<Array<{ day: string; count: bigint | number }>>`
          SELECT TO_CHAR(DATE_TRUNC('day', "timestamp" AT TIME ZONE 'UTC'), 'YYYY-MM-DD') AS day,
                 COUNT(*)::bigint AS count
          FROM "page_views"
          WHERE "profile_id" = ${profileId}::uuid AND "timestamp" >= ${currentStart}
          GROUP BY 1
        `,
        (this.prisma as any).$queryRaw<Array<{ day: string; count: bigint | number }>>`
          SELECT TO_CHAR(DATE_TRUNC('day', "timestamp" AT TIME ZONE 'UTC'), 'YYYY-MM-DD') AS day,
                 COUNT(*)::bigint AS count
          FROM "click_events"
          WHERE "profile_id" = ${profileId}::uuid AND "timestamp" >= ${currentStart}
          GROUP BY 1
        `,
        (this.prisma as any).$queryRaw<Array<{ day: string; count: bigint | number }>>`
          SELECT TO_CHAR(DATE_TRUNC('day', "timestamp" AT TIME ZONE 'UTC'), 'YYYY-MM-DD') AS day,
                 COUNT(*)::bigint AS count
          FROM "page_views"
          WHERE "profile_id" = ${profileId}::uuid AND "timestamp" >= ${heatmapStart}
          GROUP BY 1
        `,
        (this.prisma as any).$queryRaw<Array<{ day: string; count: bigint | number }>>`
          SELECT TO_CHAR(DATE_TRUNC('day', "timestamp" AT TIME ZONE 'UTC'), 'YYYY-MM-DD') AS day,
                 COUNT(*)::bigint AS count
          FROM "click_events"
          WHERE "profile_id" = ${profileId}::uuid AND "timestamp" >= ${heatmapStart}
          GROUP BY 1
        `,
        (this.prisma as any).$queryRaw<Array<{ hour: number; count: bigint | number }>>`
          SELECT EXTRACT(HOUR FROM ("timestamp" AT TIME ZONE 'UTC'))::int AS hour,
                 COUNT(*)::bigint AS count
          FROM "page_views"
          WHERE "profile_id" = ${profileId}::uuid AND "timestamp" >= ${currentStart}
          GROUP BY 1
        `,
        (this.prisma as any).$queryRaw<Array<{ hour: number; count: bigint | number }>>`
          SELECT EXTRACT(HOUR FROM ("timestamp" AT TIME ZONE 'UTC'))::int AS hour,
                 COUNT(*)::bigint AS count
          FROM "click_events"
          WHERE "profile_id" = ${profileId}::uuid AND "timestamp" >= ${currentStart}
          GROUP BY 1
        `,
        (this.prisma.clickEvent as any).groupBy({
          by: ['linkId'],
          where: { profileId, timestamp: { gte: currentStart } },
          _count: { _all: true },
        }),
        (this.prisma.pageView as any).groupBy({
          by: ['referrer'],
          where: { profileId, timestamp: { gte: currentStart } },
          _count: { _all: true },
        }),
        (this.prisma.pageView as any).groupBy({
          by: ['device'],
          where: { profileId, timestamp: { gte: currentStart } },
          _count: { _all: true },
        }),
        (this.prisma.pageView as any).groupBy({
          by: ['os'],
          where: { profileId, timestamp: { gte: currentStart } },
          _count: { _all: true },
        }),
        (this.prisma.pageView as any).groupBy({
          by: ['country'],
          where: { profileId, timestamp: { gte: currentStart } },
          _count: { _all: true },
        }),
      ]);

      currentViews = curViewsCount;
      previousViews = prevViewsCount;
      currentClicks = curClicksCount;
      previousClicks = prevClicksCount;
      links = profileLinks;

      for (const row of dailyViewsRows || []) {
        const entry = dateMap.get(row.day);
        if (entry) entry.views += Number(row.count || 0);
      }
      for (const row of dailyClicksRows || []) {
        const entry = dateMap.get(row.day);
        if (entry) entry.clicks += Number(row.count || 0);
      }
      for (const row of heatmapViewsRows || []) {
        const entry = heatmapMap.get(row.day);
        if (entry) entry.views += Number(row.count || 0);
      }
      for (const row of heatmapClicksRows || []) {
        const entry = heatmapMap.get(row.day);
        if (entry) entry.clicks += Number(row.count || 0);
      }
      for (const row of hourlyViewsRows || []) {
        const h = Number(row.hour);
        if (Number.isInteger(h) && h >= 0 && h < 24) {
          hourlyBuckets[h].views += Number(row.count || 0);
        }
      }
      for (const row of hourlyClicksRows || []) {
        const h = Number(row.hour);
        if (Number.isInteger(h) && h >= 0 && h < 24) {
          hourlyBuckets[h].clicks += Number(row.count || 0);
        }
      }
      for (const row of clicksByLinkRows || []) {
        clickMap.set(row.linkId, Number(row._count?._all || 0));
      }
      for (const row of referrerGroups || []) {
        const c = Number(row._count?._all || 0);
        totalTrackedViews += c;
        const cat = this.categorizeReferrer(row.referrer);
        sourceCount.set(cat, (sourceCount.get(cat) || 0) + c);
      }
      for (const row of deviceGroups || []) {
        const c = Number(row._count?._all || 0);
        const dev = row.device ? row.device.charAt(0).toUpperCase() + row.device.slice(1) : 'Desktop';
        deviceCount.set(dev, (deviceCount.get(dev) || 0) + c);
      }
      for (const row of osGroups || []) {
        const c = Number(row._count?._all || 0);
        const osName = row.os || 'Other';
        osCount.set(osName, (osCount.get(osName) || 0) + c);
      }
      for (const row of countryGroups || []) {
        const c = Number(row._count?._all || 0);
        const code = row.country?.trim().toUpperCase();
        if (code && /^[A-Z]{2}$/.test(code)) {
          countryCount.set(code, (countryCount.get(code) || 0) + c);
          totalGeoViews += c;
        }
      }
    } else {
      const [curV, prevV, curC, prevC, profileLinks, rawViews, rawClicks] = await Promise.all([
        this.prisma.pageView.count({
          where: { profileId, timestamp: { gte: currentStart } },
        }),
        this.prisma.pageView.count({
          where: { profileId, timestamp: { gte: previousStart, lt: currentStart } },
        }),
        this.prisma.clickEvent.count({
          where: { profileId, timestamp: { gte: currentStart } },
        }),
        this.prisma.clickEvent.count({
          where: { profileId, timestamp: { gte: previousStart, lt: currentStart } },
        }),
        this.prisma.link.findMany({
          where: { profileId },
          select: { id: true, title: true, url: true, clickCount: true, isActive: true, type: true },
        }),
        this.prisma.pageView.findMany({
          where: { profileId, timestamp: { gte: currentStart } },
          select: { timestamp: true, referrer: true, device: true, os: true, country: true },
        }),
        this.prisma.clickEvent.findMany({
          where: { profileId, timestamp: { gte: currentStart } },
          select: { timestamp: true, linkId: true },
        }),
      ]);

      currentViews = curV;
      previousViews = prevV;
      currentClicks = curC;
      previousClicks = prevC;
      links = profileLinks;
      totalTrackedViews = rawViews.length;

      for (const v of rawViews) {
        const key = v.timestamp.toISOString().split('T')[0];
        const entry = dateMap.get(key);
        if (entry) entry.views += 1;
        const hEntry = heatmapMap.get(key);
        if (hEntry && v.timestamp >= heatmapStart) hEntry.views += 1;
        const utcHour = v.timestamp.getUTCHours();
        if (utcHour >= 0 && utcHour < 24) hourlyBuckets[utcHour].views += 1;

        const cat = this.categorizeReferrer(v.referrer);
        sourceCount.set(cat, (sourceCount.get(cat) || 0) + 1);

        const dev = v.device ? v.device.charAt(0).toUpperCase() + v.device.slice(1) : 'Desktop';
        deviceCount.set(dev, (deviceCount.get(dev) || 0) + 1);

        const osName = v.os || 'Other';
        osCount.set(osName, (osCount.get(osName) || 0) + 1);

        const code = (v as { country?: string | null }).country?.trim().toUpperCase();
        if (code && /^[A-Z]{2}$/.test(code)) {
          countryCount.set(code, (countryCount.get(code) || 0) + 1);
          totalGeoViews += 1;
        }
      }

      for (const c of rawClicks) {
        const key = c.timestamp.toISOString().split('T')[0];
        const entry = dateMap.get(key);
        if (entry) entry.clicks += 1;
        const hEntry = heatmapMap.get(key);
        if (hEntry && c.timestamp >= heatmapStart) hEntry.clicks += 1;
        const utcHour = c.timestamp.getUTCHours();
        if (utcHour >= 0 && utcHour < 24) hourlyBuckets[utcHour].clicks += 1;
        clickMap.set(c.linkId, (clickMap.get(c.linkId) || 0) + 1);
      }
    }

    const calcGrowth = (curr: number, prev: number): number => {
      if (prev === 0) return curr > 0 ? 100 : 0;
      return Number((((curr - prev) / prev) * 100).toFixed(1));
    };

    const viewsGrowth = calcGrowth(currentViews, previousViews);
    const clicksGrowth = calcGrowth(currentClicks, previousClicks);
    const ctr = currentViews > 0 ? Number(((currentClicks / currentViews) * 100).toFixed(1)) : 0;
    const prevCtrRaw = previousViews > 0 ? (previousClicks / previousViews) * 100 : 0;
    const currCtrRaw = currentViews > 0 ? (currentClicks / currentViews) * 100 : 0;
    const ctrGrowth = calcGrowth(currCtrRaw, prevCtrRaw);

    const timeSeries: TimeSeriesPoint[] = Array.from(dateMap.entries()).map(([date, data]) => ({
      date,
      views: data.views,
      clicks: data.clicks,
    }));

    const heatmap90d: HeatmapDayPoint[] = Array.from(heatmapMap.entries()).map(([date, data]) => ({
      date,
      views: data.views,
      clicks: data.clicks,
      total: data.views + data.clicks,
    }));

    const hourlyDistribution: HourlyActivityPoint[] = hourlyBuckets.map((bucket, hour) => ({
      hour,
      views: bucket.views,
      clicks: bucket.clicks,
      total: bucket.views + bucket.clicks,
    }));

    const outboundLinks = links.filter((l) => {
      if (l.type === LinkType.HEADER || l.type === LinkType.DIVIDER || l.type === LinkType.NOTE) {
        return false;
      }
      if (!l.url || l.url === '#' || l.url.trim() === '') {
        return false;
      }
      return true;
    });

    const topLinks: LinkPerformanceMetric[] = outboundLinks
      .map((l) => {
        const clicks = clickMap.get(l.id) ?? 0;
        const linkCtr = currentViews > 0 ? Number(((clicks / currentViews) * 100).toFixed(1)) : 0;
        return {
          id: l.id,
          title: l.title,
          url: l.url || '',
          clicks,
          ctr: linkCtr,
        };
      })
      .sort((a, b) => b.clicks - a.clicks);

    const trackedDivisor = totalTrackedViews || 1;
    const trafficSources: CategorizedMetric[] = Array.from(sourceCount.entries())
      .map(([name, count]) => ({
        name,
        count,
        percentage: Number(((count / trackedDivisor) * 100).toFixed(1)),
      }))
      .sort((a, b) => b.count - a.count);

    const deviceBreakdown: CategorizedMetric[] = Array.from(deviceCount.entries())
      .map(([name, count]) => ({
        name,
        count,
        percentage: Number(((count / trackedDivisor) * 100).toFixed(1)),
      }))
      .sort((a, b) => b.count - a.count);

    const osBreakdown: CategorizedMetric[] = Array.from(osCount.entries())
      .map(([name, count]) => ({
        name,
        count,
        percentage: Number(((count / trackedDivisor) * 100).toFixed(1)),
      }))
      .sort((a, b) => b.count - a.count);

    const countryBreakdown: CategorizedMetric[] =
      totalGeoViews > 0
        ? Array.from(countryCount.entries())
            .map(([name, count]) => ({
              name,
              count,
              percentage: Number(((count / totalGeoViews) * 100).toFixed(1)),
            }))
            .sort((a, b) => b.count - a.count)
        : [];

    return {
      period: {
        days,
        startDate: currentStart.toISOString(),
        endDate: now.toISOString(),
      },
      metrics: {
        totalViews: currentViews,
        viewsGrowth,
        totalClicks: currentClicks,
        clicksGrowth,
        ctr,
        ctrGrowth,
        activeLinksCount: outboundLinks.filter((l) => l.isActive).length,
      },
      timeSeries,
      heatmap90d,
      hourlyDistribution,
      heatmapUnlocked,
      topLinks,
      trafficSources,
      deviceBreakdown,
      osBreakdown,
      countryBreakdown,
    };
  }
}
