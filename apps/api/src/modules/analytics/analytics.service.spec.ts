import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, ForbiddenException } from '@nestjs/common';
import { AnalyticsService } from './analytics.service';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { RedisService } from '../../infrastructure/cache/redis.service';
import { ProfileAccessService } from '../../common/services/profile-access.service';

describe('AnalyticsService', () => {
  let service: AnalyticsService;
  let prismaService: any;

  const mockProfileId = '22222222-2222-2222-2222-222222222222';
  const mockUserId = '11111111-1111-1111-1111-111111111111';
  const mockLinkId = '33333333-3333-3333-3333-333333333333';

  beforeEach(async () => {
    prismaService = {
      profile: {
        findUnique: jest.fn().mockResolvedValue({
          id: mockProfileId,
          userId: mockUserId,
        }),
      },
      link: {
        findFirst: jest.fn().mockResolvedValue({ id: mockLinkId }),
        findMany: jest.fn().mockResolvedValue([
          {
            id: mockLinkId,
            title: 'My Video',
            url: 'https://youtube.com',
            clickCount: 42n,
            isActive: true,
            type: 'LINK',
          },
        ]),
        update: jest.fn(),
      },
      subscription: {
        findFirst: jest.fn().mockResolvedValue({
          plan: { features: { analyticsRetentionDays: 365 } },
        }),
      },
      pageView: {
        create: jest.fn().mockResolvedValue({ id: 'pv-1' }),
        count: jest.fn().mockResolvedValue(100),
        findMany: jest.fn().mockResolvedValue([
          {
            timestamp: new Date(),
            referrer: 'https://instagram.com/p/123',
            device: 'mobile',
            os: 'iOS',
            country: 'BO',
          },
        ]),
      },
      clickEvent: {
        create: jest.fn().mockResolvedValue({ id: 'ce-1' }),
        count: jest.fn().mockResolvedValue(25),
        findMany: jest.fn().mockResolvedValue([
          {
            timestamp: new Date(),
            linkId: mockLinkId,
          },
        ]),
      },
      user: {
        findUnique: jest.fn().mockResolvedValue(null),
      },
      teamMember: {
        findFirst: jest.fn().mockResolvedValue(null),
      },
      $transaction: jest.fn().mockImplementation((promises) => Promise.all(promises)),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AnalyticsService,
        ProfileAccessService,
        {
          provide: PrismaService,
          useValue: prismaService,
        },
        {
          provide: RedisService,
          useValue: { get: jest.fn().mockResolvedValue(null), set: jest.fn(), del: jest.fn() },
        },
      ],
    }).compile();

    service = module.get<AnalyticsService>(AnalyticsService);
  });

  describe('recordClick', () => {
    it('should create click event and increment link clickCount', async () => {
      await service.recordClick(
        { linkId: mockLinkId, profileId: mockProfileId, referrer: 'https://instagram.com' },
        '192.168.1.1',
        'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X)',
      );

      expect(prismaService.$transaction).toHaveBeenCalled();
    });

    it('should ignore click event if link does not belong to profileId or is inactive', async () => {
      prismaService.link.findFirst.mockResolvedValueOnce(null);

      await service.recordClick(
        { linkId: mockLinkId, profileId: mockProfileId, referrer: 'https://instagram.com' },
        '192.168.1.1',
        'Mozilla/5.0',
      );

      expect(prismaService.$transaction).not.toHaveBeenCalled();
    });
  });

  describe('recordPageView', () => {
    it('should create an anonymized page view entry with optional country code', async () => {
      await service.recordPageView(
        { profileId: mockProfileId, referrer: 'https://google.com' },
        '203.0.113.195',
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
        'US',
      );

      expect(prismaService.pageView.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            profileId: mockProfileId,
            referrer: 'https://google.com',
            device: 'desktop',
            os: 'Windows',
            country: 'US',
          }),
        }),
      );
    });
  });

  describe('verifyOwnership', () => {
    it('should throw NotFoundException if profile does not exist', async () => {
      prismaService.profile.findUnique.mockResolvedValue(null);

      await expect(service.verifyOwnership(mockProfileId, mockUserId)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw ForbiddenException if user is not profile owner and not admin', async () => {
      prismaService.profile.findUnique.mockResolvedValue({
        id: mockProfileId,
        userId: 'other-user',
      });

      await expect(service.verifyOwnership(mockProfileId, mockUserId, 'CREATOR')).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('should pass if user is admin even if not owner', async () => {
      prismaService.profile.findUnique.mockResolvedValue({
        id: mockProfileId,
        userId: 'other-user',
      });

      const res = await service.verifyOwnership(mockProfileId, mockUserId, 'SUPER_ADMIN');
      expect(res).toBeDefined();
    });
  });

  describe('getProfileAnalytics', () => {
    it('should return calculated metrics, timeSeries, and breakdowns', async () => {
      const result = await service.getProfileAnalytics(mockProfileId, 7);

      expect(result).toBeDefined();
      expect(result.period.days).toBe(7);
      expect(result.metrics.totalViews).toBe(100);
      expect(result.metrics.totalClicks).toBe(25);
      expect(result.metrics.ctr).toBe(25);
      expect(result.metrics.ctrGrowth).toBe(0);
      expect(result.timeSeries).toHaveLength(7);
      expect(result.heatmap90d).toHaveLength(90);
      expect(result.hourlyDistribution).toHaveLength(24);
      expect(result.heatmapUnlocked).toBe(true);
      expect(result.topLinks).toHaveLength(1);
      expect(result.topLinks[0].title).toBe('My Video');
      expect(result.trafficSources[0].name).toBe('Instagram');
      expect(result.countryBreakdown).toEqual([{ name: 'BO', count: 1, percentage: 100 }]);
    });

    it('should exclude dividers, headers, notes, and placeholder links from topLinks and activeLinksCount', async () => {
      prismaService.link.findMany.mockResolvedValue([
        {
          id: 'link-1',
          title: 'My Outbound Link',
          url: 'https://youtube.com',
          clickCount: 10n,
          isActive: true,
          type: 'LINK',
        },
        {
          id: 'link-divider',
          title: 'Divider',
          url: '#',
          clickCount: 0n,
          isActive: true,
          type: 'DIVIDER',
        },
        {
          id: 'link-header',
          title: 'Section Header',
          url: '#',
          clickCount: 0n,
          isActive: true,
          type: 'HEADER',
        },
        {
          id: 'link-note',
          title: 'Important Note',
          url: 'Some note text',
          clickCount: 0n,
          isActive: true,
          type: 'NOTE',
        },
      ]);

      const result = await service.getProfileAnalytics(mockProfileId, 7);

      expect(result.topLinks).toHaveLength(1);
      expect(result.topLinks[0].title).toBe('My Outbound Link');
      expect(result.metrics.activeLinksCount).toBe(1);
    });

    it('should clamp requested days to the owner subscription analyticsRetentionDays and fail closed to 7d when sub is null', async () => {
      prismaService.subscription.findFirst.mockResolvedValueOnce({
        plan: { features: { analyticsRetentionDays: 7 } },
      });

      const result = await service.getProfileAnalytics(mockProfileId, 90, 'CREATOR');
      expect(result.period.days).toBe(7);
      expect(result.timeSeries).toHaveLength(7);

      prismaService.subscription.findFirst.mockResolvedValueOnce(null);
      const nullSubRes = await service.getProfileAnalytics(mockProfileId, 90, 'CREATOR');
      expect(nullSubRes.period.days).toBe(7);
      expect(nullSubRes.heatmapUnlocked).toBe(false);
      expect(nullSubRes.heatmap90d).toHaveLength(90);
      expect(nullSubRes.hourlyDistribution).toHaveLength(24);
    });

    it('should permit VIEWER collaborators in verifyOwnership and support Editor role weight', async () => {
      prismaService.profile.findUnique.mockResolvedValueOnce({
        id: mockProfileId,
        userId: 'other-owner',
        username: 'owner',
      });
      prismaService.user.findUnique.mockResolvedValueOnce({
        email: 'viewer@onelink.bio',
        isBanned: false,
      });
      prismaService.teamMember.findFirst.mockResolvedValueOnce({
        id: 'mem-1',
        role: 'Viewer',
        status: 'Active',
      });

      const viewerAccess = await service.verifyOwnership(mockProfileId, mockUserId, 'CREATOR');
      expect(viewerAccess.username).toBe('owner');
    });
  });
});
