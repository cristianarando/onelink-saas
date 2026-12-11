import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { LinkType } from '@repo/prisma';
import { LinkService } from './link.service';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { SentinelAiService } from '../sentinel-ai/sentinel-ai.service';
import { RedisService } from '../../infrastructure/cache/redis.service';
import { ProfileAccessService } from '../../common/services/profile-access.service';

describe('LinkService Phase 3 — HUB, Smart Routing, Bulk Actions & Health Probes', () => {
  let service: LinkService;
  let prismaService: any;
  let sentinelAiService: {
    evaluateUrl: jest.Mock;
    recordSecurityFlag: jest.Mock;
  };
  let redisService: {
    del: jest.Mock;
  };

  const mockProfileId = '22222222-2222-2222-2222-222222222222';
  const mockUserId = '11111111-1111-1111-1111-111111111111';

  beforeEach(async () => {
    prismaService = {
      profile: {
        findUnique: jest.fn().mockResolvedValue({
          id: mockProfileId,
          userId: mockUserId,
          username: 'alexrivera',
        }),
      },
      link: {
        findFirst: jest.fn().mockResolvedValue(null),
        findMany: jest.fn().mockResolvedValue([]),
        create: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn().mockResolvedValue({ count: 2 }),
        delete: jest.fn(),
        deleteMany: jest.fn().mockResolvedValue({ count: 2 }),
        findUnique: jest.fn(),
        count: jest.fn().mockResolvedValue(0),
      },
      user: {
        findUnique: jest.fn().mockResolvedValue(null),
      },
      teamMember: {
        findFirst: jest.fn().mockResolvedValue(null),
      },
      subscription: {
        findFirst: jest.fn().mockResolvedValue({
          plan: {
            code: 'ENTERPRISE',
            features: {
              maxLinks: 9999,
              scheduledLinks: true,
              passwordProtection: true,
              ageRestriction: true,
              maxRoutingRules: 12,
              hubLandings: true,
              linkHealthMonitor: true,
            },
          },
        }),
      },
      $transaction: jest.fn((promises: Promise<unknown>[]) => Promise.all(promises)),
    };

    sentinelAiService = {
      evaluateUrl: jest.fn().mockResolvedValue({
        isSafe: true,
        riskScore: 0.02,
        action: 'ALLOW',
        aiConfidence: 0.99,
        signals: [],
      }),
      recordSecurityFlag: jest.fn().mockResolvedValue({ id: 'flag-1' }),
    };

    redisService = {
      del: jest.fn().mockResolvedValue(1),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LinkService,
        ProfileAccessService,
        { provide: PrismaService, useValue: prismaService },
        { provide: SentinelAiService, useValue: sentinelAiService },
        { provide: RedisService, useValue: redisService },
      ],
    }).compile();

    service = module.get<LinkService>(LinkService);
  });

  it('enforces Enterprise gate on HUB creation and validates subLink URLs with Sentinel AI', async () => {
    prismaService.subscription.findFirst.mockResolvedValueOnce({
      plan: {
        code: 'PRO',
        features: { maxLinks: 9999, maxRoutingRules: 2, hubLandings: false },
      },
    });

    await expect(
      service.createLink(
        mockProfileId,
        mockUserId,
        {
          title: 'InsideLink Architecture',
          type: LinkType.HUB,
          hubConfig: {
            eyebrow: 'Engineering',
            summary: 'Micro-landing showcase',
            subLinks: [
              {
                id: 'repo',
                label: 'GitHub',
                url: 'https://github.com/cristianarando/inside-link',
                variant: 'primary',
              },
            ],
            gallery: [],
          },
        },
        '127.0.0.1',
        'CREATOR',
      ),
    ).rejects.toThrow(ForbiddenException);

    prismaService.link.findFirst.mockResolvedValue(null);
    prismaService.link.create.mockResolvedValue({
      id: 'hub-1',
      profileId: mockProfileId,
      title: 'InsideLink Architecture',
      url: null,
      type: LinkType.HUB,
      hubSlug: 'insidelink-architecture',
      position: 0,
      clickCount: 0n,
    });

    const created = await service.createLink(
      mockProfileId,
      mockUserId,
      {
        title: 'InsideLink Architecture',
        type: LinkType.HUB,
        hubConfig: {
          eyebrow: 'Engineering',
          summary: 'Micro-landing showcase',
          subLinks: [
            {
              id: 'repo',
              label: 'GitHub',
              url: 'https://github.com/cristianarando/inside-link',
              variant: 'primary',
            },
          ],
          gallery: [],
        },
      },
      '127.0.0.1',
      'CREATOR',
    );

    expect(created.hubSlug).toBe('insidelink-architecture');
    expect(sentinelAiService.evaluateUrl).toHaveBeenCalledWith(
      'https://github.com/cristianarando/inside-link',
    );
  });

  it('rejects duplicate explicit hubSlug on the same profile', async () => {
    prismaService.link.findFirst
      .mockResolvedValueOnce({ position: 0 })
      .mockResolvedValueOnce({ id: 'existing-hub' });

    await expect(
      service.createLink(mockProfileId, mockUserId, {
        title: 'Duplicate Slug HUB',
        type: LinkType.HUB,
        hubSlug: 'taken-slug',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('enforces tier caps on smart routing rules (Free=0, Pro=2)', async () => {
    prismaService.subscription.findFirst.mockResolvedValueOnce({
      plan: { code: 'FREE', features: { maxLinks: 5, maxRoutingRules: 0 } },
    });

    await expect(
      service.createLink(
        mockProfileId,
        mockUserId,
        {
          title: 'Routed Link',
          url: 'https://example.com',
          routingRules: [
            { id: 'r1', destinationUrl: 'https://es.example.com', languages: ['es'] },
          ],
        },
        '127.0.0.1',
        'CREATOR',
      ),
    ).rejects.toThrow(ForbiddenException);

    prismaService.subscription.findFirst.mockResolvedValueOnce({
      plan: { code: 'PRO', features: { maxLinks: 9999, maxRoutingRules: 2 } },
    });

    await expect(
      service.createLink(
        mockProfileId,
        mockUserId,
        {
          title: 'Over Quota Routed Link',
          url: 'https://example.com',
          routingRules: [
            { id: 'r1', destinationUrl: 'https://1.example.com', countries: ['US'] },
            { id: 'r2', destinationUrl: 'https://2.example.com', countries: ['CA'] },
            { id: 'r3', destinationUrl: 'https://3.example.com', countries: ['GB'] },
          ],
        },
        '127.0.0.1',
        'CREATOR',
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('executes profile-scoped bulk actions without cross-profile leakage', async () => {
    const res = await service.bulkAction(mockProfileId, mockUserId, {
      linkIds: ['aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'],
      action: 'PAUSE',
    });

    expect(res).toEqual({ success: true, action: 'PAUSE', affectedCount: 2 });
    expect(prismaService.link.updateMany).toHaveBeenCalledWith({
      where: {
        id: {
          in: ['aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'],
        },
        profileId: mockProfileId,
      },
      data: { isActive: false },
    });
    expect(redisService.del).toHaveBeenCalledWith('profile:alexrivera');
  });

  it('blocks SSRF targets in runHealthCheck before making network calls', async () => {
    const fetchSpy = jest.spyOn(global, 'fetch');
    prismaService.link.findMany.mockResolvedValue([
      { id: 'ssrf-1', title: 'Local', url: 'http://127.0.0.1:8080/secret' },
      { id: 'ssrf-2', title: 'Metadata', url: 'http://169.254.169.254/latest/meta-data/' },
    ]);
    prismaService.link.update.mockResolvedValue({});

    const summary = await service.runHealthCheck(mockProfileId, mockUserId);

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(summary.checkedCount).toBe(2);
    expect(summary.results).toEqual([
      { id: 'ssrf-1', status: 'broken', statusCode: null, latencyMs: 0 },
      { id: 'ssrf-2', status: 'broken', statusCode: null, latencyMs: 0 },
    ]);
    fetchSpy.mockRestore();
  });

  it('never leaks PIN-protected URLs in resolveSmartRoute and resolves headers for open links', async () => {
    prismaService.link.findUnique.mockResolvedValueOnce({
      id: 'pin-link',
      url: 'https://secret.example.com',
      type: LinkType.LINK,
      isActive: true,
      startsAt: null,
      expiresAt: null,
      isPasswordProtected: true,
      routingRules: [{ id: 'r1', destinationUrl: 'https://secret-es.example.com', languages: ['es'] }],
      profile: { username: 'alexrivera', isPublished: true, user: { isBanned: false } },
    });

    const locked = await service.resolveSmartRoute('pin-link', { 'accept-language': 'es-BO' });
    expect(locked.requiresPin).toBe(true);
    expect(locked.destinationUrl).toBeNull();

    prismaService.link.findUnique.mockResolvedValueOnce({
      id: 'open-link',
      url: 'https://fallback.example.com',
      type: LinkType.LINK,
      isActive: true,
      startsAt: null,
      expiresAt: null,
      isPasswordProtected: false,
      routingRules: [
        {
          id: 'ios-rule',
          label: 'iOS App Store',
          destinationUrl: 'https://apps.apple.com/app/test',
          os: ['iOS'],
        },
      ],
      profile: { username: 'alexrivera', isPublished: true, user: { isBanned: false } },
    });

    const resolved = await service.resolveSmartRoute('open-link', {
      'user-agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)',
    });
    expect(resolved.requiresPin).toBe(false);
    expect(resolved.matchedRuleId).toBe('ios-rule');
    expect(resolved.destinationUrl).toBe('https://apps.apple.com/app/test');
  });
});
