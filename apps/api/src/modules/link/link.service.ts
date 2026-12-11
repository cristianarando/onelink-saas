import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { SecurityFlagStatus, LinkType, Role } from '@repo/prisma';
import { RedisService } from '../../infrastructure/cache/redis.service';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { SentinelAiService } from '../sentinel-ai/sentinel-ai.service';
import { ProfileAccessService, CollaboratorPermissionLevel } from '../../common/services/profile-access.service';
import { CreateLinkDto, UpdateLinkDto, ReorderItemDto } from './dto/link.dto';
import { isValidWebUrl } from '@repo/shared';
import { fetchUrlMetadata, UrlMetadataResult } from './url-metadata.util';

@Injectable()
export class LinkService {
  private readonly logger = new Logger(LinkService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly sentinelAi: SentinelAiService,
    private readonly redis: RedisService,
    private readonly profileAccess: ProfileAccessService,
  ) {}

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

    const isPrivileged = role === Role.OWNER || role === Role.SUPER_ADMIN;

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

    // 5. Persist link to PostgreSQL
    const created = await this.prisma.link.create({
      data: {
        profileId,
        title: dto.title,
        url: normalizedUrl,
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
      },
      select: {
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
        createdAt: true,
        updatedAt: true,
      },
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
      select: {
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
        createdAt: true,
        updatedAt: true,
      },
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

    const isPrivileged = role === Role.OWNER || role === Role.SUPER_ADMIN;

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

    const updated = await this.prisma.link.update({
      where: { id: linkId },
      data: {
        title: dto.title,
        url: normalizedUrl,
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
      },
      select: {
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
        createdAt: true,
        updatedAt: true,
      },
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
