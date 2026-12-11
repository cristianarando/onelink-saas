import { Test, TestingModule } from '@nestjs/testing';
import { SentinelAiService } from '../sentinel-ai/sentinel-ai.service';
import { NotFoundException, ForbiddenException } from '@nestjs/common';
import { Prisma } from '@repo/prisma';
import {
  DEFAULT_PRO_WIDGETS_CONFIG,
  ProWidgetsConfigSchema,
  parseAudioWidgetSource,
} from '@repo/shared';
import { ProfileService } from './profile.service';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { RedisService } from '../../infrastructure/cache/redis.service';
import { ProfileAccessService } from '../../common/services/profile-access.service';

describe('ProfileService', () => {
  let service: ProfileService;
  let prisma: any;
  let redis: {
    get: jest.Mock;
    set: jest.Mock;
    del: jest.Mock;
  };

  const mockProfile = {
    id: '22222222-2222-2222-2222-222222222222',
    userId: '33333333-3333-3333-3333-333333333333',
    username: 'alexrivera',
    title: 'Alex Rivera',
    bio: 'Creator & Tech Lead',
    avatarUrl: 'https://cdn.onelink.bio/avatar.webp',
    isPublished: true,
    seoTitle: 'Alex Rivera Links',
    seoDesc: 'Explore all projects and socials',
    ogImageUrl: null,
    theme: {
      id: '11111111-1111-1111-1111-111111111111',
      name: 'Minimal Dark',
      bgType: 'SOLID',
      bgValue: '#09090b',
    },
    customTheme: null,
    links: [
      {
        id: '44444444-4444-4444-4444-444444444444',
        title: 'YouTube',
        url: 'https://youtube.com/@alexrivera',
        type: 'LINK',
        position: 0,
        thumbnailUrl: null,
      },
    ],
    socialLinks: [
      {
        id: '55555555-5555-5555-5555-555555555555',
        platform: 'TWITTER',
        url: 'https://x.com/alexrivera',
        position: 0,
      },
    ],
    user: {
      name: 'Alex Rivera',
      isBanned: false,
    },
  };

  beforeEach(async () => {
    prisma = {
      profile: {
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      customTheme: {
        upsert: jest.fn(),
        deleteMany: jest.fn(),
      },
      socialLink: {
        findMany: jest.fn().mockResolvedValue([]),
        findFirst: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
        deleteMany: jest.fn(),
        updateMany: jest.fn(),
      },
      link: {
        findMany: jest.fn().mockResolvedValue([]),
        findFirst: jest.fn(),
        create: jest.fn(),
        deleteMany: jest.fn(),
      },
      user: {
        findUnique: jest.fn().mockResolvedValue(null),
      },
      teamMember: {
        findFirst: jest.fn().mockResolvedValue(null),
      },
      subscription: {
        findFirst: jest.fn().mockResolvedValue({
          plan: { code: 'PRO', features: { customThemes: true } },
        }),
      },
      theme: {
        findFirst: jest.fn().mockResolvedValue(null),
      },
      $transaction: jest.fn((arg: any) => (typeof arg === 'function' ? arg(prisma) : Promise.all(arg))),
    };

    redis = {
      get: jest.fn(),
      set: jest.fn(),
      del: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProfileService,
        ProfileAccessService,
        { provide: PrismaService, useValue: prisma },
        { provide: RedisService, useValue: redis },
        {
          provide: SentinelAiService,
          useValue: {
            evaluateUrl: jest.fn().mockResolvedValue({ isSafe: true, riskScore: 0 }),
            recordSecurityFlag: jest.fn().mockResolvedValue(null),
          },
        },
      ],
    }).compile();

    service = module.get<ProfileService>(ProfileService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getPublicProfile (Cache-Aside)', () => {
    it('should return cached profile from Redis if present (fast path)', async () => {
      const cachedPayload = { username: 'alexrivera', title: 'Alex Rivera', links: [] };
      redis.get.mockResolvedValue(cachedPayload);

      const result = await service.getPublicProfile('alexrivera');

      expect(redis.get).toHaveBeenCalledWith('profile:alexrivera');
      expect(prisma.profile.findUnique).not.toHaveBeenCalled();
      expect(result).toEqual(cachedPayload);
    });

    it('should query PostgreSQL, cache in Redis, and return profile on cache miss', async () => {
      redis.get.mockResolvedValue(null);
      prisma.profile.findUnique.mockResolvedValue(mockProfile);

      const result = await service.getPublicProfile('alexrivera');

      expect(redis.get).toHaveBeenCalledWith('profile:alexrivera');
      expect(prisma.profile.findUnique).toHaveBeenCalled();
      expect(redis.set).toHaveBeenCalledWith(
        'profile:alexrivera',
        expect.objectContaining({ username: 'alexrivera' }),
        3600,
      );
      expect(result.username).toBe('alexrivera');
    });

    it('should throw NotFoundException if profile does not exist', async () => {
      redis.get.mockResolvedValue(null);
      prisma.profile.findUnique.mockResolvedValue(null);

      await expect(service.getPublicProfile('unknown')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw NotFoundException if creator user is banned', async () => {
      redis.get.mockResolvedValue(null);
      prisma.profile.findUnique.mockResolvedValue({
        ...mockProfile,
        user: { name: 'Banned User', isBanned: true },
      });

      await expect(service.getPublicProfile('alexrivera')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('updateProfile', () => {
    it('should update profile fields and invalidate Redis cache', async () => {
      prisma.profile.findUnique.mockResolvedValue({
        id: mockProfile.id,
        userId: mockProfile.userId,
        username: mockProfile.username,
      });
      prisma.profile.update.mockResolvedValue({
        ...mockProfile,
        bio: 'Updated Bio',
      });

      const result = await service.updateProfile(
        mockProfile.id,
        mockProfile.userId,
        { bio: 'Updated Bio' },
      );

      expect(prisma.profile.update).toHaveBeenCalledWith({
        where: { id: mockProfile.id },
        data: expect.objectContaining({ bio: 'Updated Bio' }),
        include: { theme: true, customTheme: true },
      });
      expect(redis.del).toHaveBeenCalledWith('profile:alexrivera');
      expect(result.bio).toBe('Updated Bio');
    });

    it('should update vcardEnabled preference cleanly', async () => {
      prisma.profile.findUnique.mockResolvedValue({
        id: mockProfile.id,
        userId: mockProfile.userId,
        username: mockProfile.username,
      });
      prisma.profile.update.mockResolvedValue({
        ...mockProfile,
        vcardEnabled: false,
      });

      const result = await service.updateProfile(
        mockProfile.id,
        mockProfile.userId,
        { vcardEnabled: false },
      );

      expect(prisma.profile.update).toHaveBeenCalledWith({
        where: { id: mockProfile.id },
        data: expect.objectContaining({ vcardEnabled: false }),
        include: { theme: true, customTheme: true },
      });
      expect(result.vcardEnabled).toBe(false);
    });

    it('should throw ForbiddenException if user is not profile owner', async () => {
      prisma.profile.findUnique.mockResolvedValue({
        id: mockProfile.id,
        userId: 'other-user-id',
        username: mockProfile.username,
      });

      await expect(
        service.updateProfile(mockProfile.id, mockProfile.userId, { bio: 'Hacked' }),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('upsertCustomTheme', () => {
    it('should upsert custom theme and invalidate Redis cache', async () => {
      prisma.profile.findUnique.mockResolvedValue({
        id: mockProfile.id,
        userId: mockProfile.userId,
        username: mockProfile.username,
      });
      prisma.customTheme.upsert.mockResolvedValue({
        id: 'theme-uuid',
        profileId: mockProfile.id,
        bgValue: '#000000',
      });

      const customDto = {
        bgType: 'SOLID' as const,
        bgValue: '#000000',
        btnStyle: 'FILLED' as const,
        btnColor: '#ffffff',
        btnTextColor: '#000000',
        fontFamily: 'Inter',
        textColor: '#ffffff',
        btnRadius: 9999,
      };

      const result = await service.upsertCustomTheme(
        mockProfile.id,
        mockProfile.userId,
        customDto,
      );

      expect(prisma.customTheme.upsert).toHaveBeenCalled();
      expect(redis.del).toHaveBeenCalledWith('profile:alexrivera');
      expect(result.bgValue).toBe('#000000');
    });
  });

  describe('createSocialLink', () => {
    it('should append social link with auto-incremented position and invalidate cache', async () => {
      prisma.profile.findUnique.mockResolvedValue({
        id: mockProfile.id,
        userId: mockProfile.userId,
        username: mockProfile.username,
      });
      prisma.socialLink.findFirst.mockResolvedValue({ position: 2 });
      prisma.socialLink.create.mockResolvedValue({
        id: 'new-social-id',
        profileId: mockProfile.id,
        platform: 'GITHUB',
        url: 'https://github.com/alexrivera',
        position: 3,
        isActive: true,
      });

      const result = await service.createSocialLink(
        mockProfile.id,
        mockProfile.userId,
        {
          platform: 'GITHUB',
          url: 'https://github.com/alexrivera',
        },
      );

      expect(prisma.socialLink.create).toHaveBeenCalledWith({
        data: {
          profileId: mockProfile.id,
          platform: 'GITHUB',
          url: 'https://github.com/alexrivera',
          position: 3,
          isActive: true,
        },
      });
      expect(redis.del).toHaveBeenCalledWith('profile:alexrivera');
      expect(result.position).toBe(3);
    });
  });

  describe('importProfileSnapshot', () => {
    it('should replace links in REPLACE mode and invalidate Redis cache', async () => {
      prisma.profile.findUnique.mockResolvedValue({
        id: mockProfile.id,
        userId: mockProfile.userId,
        username: mockProfile.username,
      });

      const res = await service.importProfileSnapshot(mockProfile.id, mockProfile.userId, {
        mode: 'REPLACE',
        title: 'Restored Name',
        links: [
          {
            title: 'Restored Portfolio',
            url: 'https://github.com/crisarando',
            type: 'LINK',
          },
        ],
      });

      expect(prisma.link.deleteMany).toHaveBeenCalledWith({ where: { profileId: mockProfile.id } });
      expect(prisma.link.create).toHaveBeenCalledTimes(1);
      expect(redis.del).toHaveBeenCalledWith('profile:alexrivera');
      expect(res).toEqual({
        success: true,
        mode: 'REPLACE',
        importedLinks: 1,
        importedSocials: 0,
      });
    });

    it('should block malicious URLs during snapshot import via Sentinel AI', async () => {
      prisma.profile.findUnique.mockResolvedValue({
        id: mockProfile.id,
        userId: mockProfile.userId,
        username: mockProfile.username,
      });

      const sentinel = (service as any).sentinelAi;
      sentinel.evaluateUrl.mockResolvedValueOnce({
        isSafe: false,
        riskScore: 0.96,
        threatType: 'PHISHING',
        aiConfidence: 0.99,
        action: 'BLOCK_IMMEDIATE',
        signals: ['Phishing heuristic'],
      });

      await expect(
        service.importProfileSnapshot(mockProfile.id, mockProfile.userId, {
          mode: 'MERGE',
          links: [
            {
              title: 'Suspicious Link',
              url: 'https://paypal-verify-login.xyz/auth',
              type: 'LINK',
            },
          ],
        }),
      ).rejects.toThrow('Imported URL blocked by Sentinel AI');

      expect(prisma.link.create).not.toHaveBeenCalled();
    });
  });

  describe('security regressions (P0)', () => {
    it('should exclude password field when calling getProfileByUserId', async () => {
      prisma.profile.findUnique.mockResolvedValueOnce(mockProfile);
      await service.getProfileByUserId(mockProfile.userId);
      const callArg = prisma.profile.findUnique.mock.calls[0]?.[0];
      expect(callArg?.include?.links?.select).toBeDefined();
      expect(callArg?.include?.links?.select?.password).toBeUndefined();
    });

    it('should fail closed on custom themes when sub is null, prevent partial matchingPreset bypass, and require SUPER_ADMIN rather than ADMIN', async () => {
      prisma.profile.findUnique.mockResolvedValue({
        id: mockProfile.id,
        userId: mockProfile.userId,
        username: mockProfile.username,
      });
      prisma.user.findUnique.mockResolvedValue({ email: 'user@example.com', role: 'CREATOR' });
      prisma.subscription.findFirst.mockResolvedValueOnce(null);

      // Matching only btnColor without matching bgValue must NOT bypass customThemes gate
      await expect(
        service.upsertCustomTheme(
          mockProfile.id,
          mockProfile.userId,
          {
            bgType: 'SOLID',
            bgValue: '#123456',
            btnStyle: 'FILLED',
            btnColor: '#ffffff',
            btnTextColor: '#000000',
            fontFamily: 'Inter',
            textColor: '#ffffff',
            btnRadius: 8,
          },
          'ADMIN',
        ),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should reject Free tier using Pro procedural bgPattern or heroArtwork even on standard preset colors', async () => {
      prisma.profile.findUnique.mockResolvedValue({
        id: mockProfile.id,
        userId: mockProfile.userId,
        username: mockProfile.username,
      });
      prisma.user.findUnique.mockResolvedValue({ email: 'free@example.com', role: 'CREATOR' });
      prisma.subscription.findFirst.mockResolvedValue({
        plan: { code: 'FREE', features: { customThemes: false } },
      });

      await expect(
        service.upsertCustomTheme(mockProfile.id, mockProfile.userId, {
          bgType: 'SOLID',
          bgValue: '#09090b',
          bgPattern: 'AURORA',
          btnStyle: 'FILLED',
          btnColor: '#18181b',
          btnTextColor: '#fafafa',
          fontFamily: 'Geist',
          textColor: '#fafafa',
          btnRadius: 9999,
        }),
      ).rejects.toThrow(ForbiddenException);

      await expect(
        service.upsertCustomTheme(mockProfile.id, mockProfile.userId, {
          bgType: 'SOLID',
          bgValue: '#09090b',
          heroArtwork: 'onelink-architecture',
          btnStyle: 'FILLED',
          btnColor: '#18181b',
          btnTextColor: '#fafafa',
          fontFamily: 'Geist',
          textColor: '#fafafa',
          btnRadius: 9999,
        }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should persist procedural substrate, scrim, blur, cardStyle, heroArtwork, and accentColor for Pro users', async () => {
      prisma.profile.findUnique.mockResolvedValue({
        id: mockProfile.id,
        userId: mockProfile.userId,
        username: mockProfile.username,
      });
      prisma.user.findUnique.mockResolvedValue({ email: 'pro@example.com', role: 'CREATOR' });
      prisma.subscription.findFirst.mockResolvedValue({
        plan: { code: 'PRO', features: { customThemes: true } },
      });
      prisma.customTheme.upsert.mockImplementation(
        ({ create }: { create: Record<string, unknown> }) => Promise.resolve(create),
      );

      const result = await service.upsertCustomTheme(mockProfile.id, mockProfile.userId, {
        bgType: 'IMAGE',
        bgValue: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe',
        bgPattern: 'GRID',
        bgScrimOpacity: 72,
        bgBlur: 6,
        cardStyle: 'GLASS',
        heroArtwork: 'kerr-black-hole',
        accentColor: '#38bdf8',
        btnStyle: 'GLASS',
        btnColor: '#38bdf8',
        btnTextColor: '#ffffff',
        fontFamily: 'Space Grotesk',
        textColor: '#fafafa',
        btnRadius: 12,
      });

      expect(result.bgPattern).toBe('GRID');
      expect(result.bgScrimOpacity).toBe(72);
      expect(result.bgBlur).toBe(6);
      expect(result.cardStyle).toBe('GLASS');
      expect(result.heroArtwork).toBe('kerr-black-hole');
      expect(result.accentColor).toBe('#38bdf8');
    });

    it('should gate modular Kinetic FX fields on Free tier and persist them for Pro users', async () => {
      prisma.profile.findUnique.mockResolvedValue({
        id: mockProfile.id,
        userId: mockProfile.userId,
        username: mockProfile.username,
      });
      prisma.user.findUnique.mockResolvedValue({ email: 'free@example.com', role: 'CREATOR' });
      prisma.subscription.findFirst.mockResolvedValue({
        plan: { code: 'FREE', features: { customThemes: false } },
      });

      await expect(
        service.upsertCustomTheme(mockProfile.id, mockProfile.userId, {
          bgType: 'SOLID',
          bgValue: '#09090b',
          particleEffect: 'EMBERS',
          titleEffect: 'TYPEWRITER',
          stickyMobileBar: true,
          btnStyle: 'FILLED',
          btnColor: '#18181b',
          btnTextColor: '#fafafa',
          fontFamily: 'Geist',
          textColor: '#fafafa',
          btnRadius: 9999,
        }),
      ).rejects.toThrow(ForbiddenException);

      prisma.user.findUnique.mockResolvedValue({ email: 'pro@example.com', role: 'CREATOR' });
      prisma.subscription.findFirst.mockResolvedValue({
        plan: { code: 'PRO', features: { customThemes: true } },
      });
      prisma.customTheme.upsert.mockImplementation(
        ({ create }: { create: Record<string, unknown> }) => Promise.resolve(create),
      );

      const proKinetic = await service.upsertCustomTheme(mockProfile.id, mockProfile.userId, {
        bgType: 'SOLID',
        bgValue: '#09090b',
        cardStyle: 'KINETIC_SLASH',
        accentColor: '#e8763a',
        particleEffect: 'EMBERS',
        titleEffect: 'TYPEWRITER',
        heroStyle: 'FULL_BLEED',
        heroBannerUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe',
        socialStyle: 'KINETIC_WAVE',
        scrollAutoActivate: true,
        stickyMobileBar: true,
        btnStyle: 'FILLED',
        btnColor: '#18181b',
        btnTextColor: '#fafafa',
        fontFamily: 'Cinzel',
        textColor: '#fafafa',
        btnRadius: 4,
      });

      expect(proKinetic.cardStyle).toBe('KINETIC_SLASH');
      expect(proKinetic.particleEffect).toBe('EMBERS');
      expect(proKinetic.titleEffect).toBe('TYPEWRITER');
      expect(proKinetic.heroStyle).toBe('FULL_BLEED');
      expect(proKinetic.heroBannerUrl).toBe(
        'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe',
      );
      expect(proKinetic.socialStyle).toBe('KINETIC_WAVE');
      expect(proKinetic.scrollAutoActivate).toBe(true);
      expect(proKinetic.stickyMobileBar).toBe(true);
    });

    it('should reject getSocialLinks when unauthenticated target profile is unpublished or banned', async () => {
      prisma.profile.findUnique.mockResolvedValueOnce({
        id: mockProfile.id,
        isPublished: false,
        user: { isBanned: false },
      });
      await expect(service.getSocialLinks(mockProfile.id)).rejects.toThrow(NotFoundException);
    });

    it('should persist layoutMode & enablePublicFilters for Pro and serve active public HUB while redacting PIN-protected HUBs', async () => {
      prisma.profile.findUnique.mockResolvedValueOnce({
        id: mockProfile.id,
        userId: mockProfile.userId,
        username: mockProfile.username,
      });
      prisma.user.findUnique.mockResolvedValue({ email: 'pro@example.com', role: 'CREATOR' });
      prisma.subscription.findFirst.mockResolvedValue({
        plan: { code: 'PRO', features: { customThemes: true } },
      });
      prisma.customTheme.upsert.mockImplementation(
        ({ create }: { create: Record<string, unknown> }) => Promise.resolve(create),
      );

      const saved = await service.upsertCustomTheme(mockProfile.id, mockProfile.userId, {
        bgType: 'SOLID',
        bgValue: '#09090b',
        layoutMode: 'BENTO',
        enablePublicFilters: true,
        btnStyle: 'FILLED',
        btnColor: '#18181b',
        btnTextColor: '#fafafa',
        fontFamily: 'Geist',
        textColor: '#fafafa',
        btnRadius: 12,
      });

      expect(saved.layoutMode).toBe('BENTO');
      expect(saved.enablePublicFilters).toBe(true);

      prisma.profile.findUnique.mockResolvedValueOnce({
        id: mockProfile.id,
        username: 'alexrivera',
        title: 'Alex',
        bio: 'Bio',
        avatarUrl: null,
        isPublished: true,
        theme: null,
        customTheme: null,
        socialLinks: [],
        user: { isBanned: false, subscriptions: [] },
      });
      prisma.link.findFirst.mockResolvedValueOnce({
        id: 'hub-1',
        title: 'My Project HUB',
        type: 'HUB',
        hubSlug: 'my-project',
        isPasswordProtected: true,
        hubConfig: { summary: 'Secret sublinks', subLinks: [] },
        startsAt: null,
        expiresAt: null,
      });

      const res = await service.getPublicHub('alexrivera', 'my-project');
      expect(res.hub.hubSlug).toBe('my-project');
      expect(res.hub.hubConfig).toBeNull();
    });

    it('should enforce Creator Pro tier gate for Pro Widgets and validate audio/CTA payloads', async () => {
      expect(parseAudioWidgetSource('https://cdn.example.com/set.mp3')).toEqual({
        kind: 'direct-audio',
        audioUrl: 'https://cdn.example.com/set.mp3',
        format: 'MP3',
      });
      expect(
        parseAudioWidgetSource('https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT'),
      ).toMatchObject({ kind: 'spotify' });
      expect(parseAudioWidgetSource('javascript:alert(1)')).toBeNull();
      expect(() =>
        ProWidgetsConfigSchema.parse({
          metricTile: { githubTarget: 'https://evil.com/x' },
        }),
      ).toThrow();

      // Free plan rejected when enabling a Pro Widget
      prisma.profile.findUnique.mockResolvedValue({
        id: mockProfile.id,
        userId: mockProfile.userId,
        username: mockProfile.username,
      });
      prisma.user.findUnique.mockResolvedValue({ email: 'free@example.com', role: 'CREATOR' });
      prisma.subscription.findFirst.mockResolvedValue({
        plan: { code: 'FREE', features: { customThemes: false } },
      });

      await expect(
        service.upsertCustomTheme(mockProfile.id, mockProfile.userId, {
          bgType: 'SOLID',
          bgValue: '#09090b',
          proWidgets: {
            ...DEFAULT_PRO_WIDGETS_CONFIG,
            audio: {
              enabled: true,
              title: 'Focus Tape',
              artist: null,
              sourceUrl: 'https://cdn.example.com/focus.mp3',
              coverUrl: null,
            },
          },
          btnStyle: 'FILLED',
          btnColor: '#18181b',
          btnTextColor: '#fafafa',
          fontFamily: 'Geist',
          textColor: '#fafafa',
          btnRadius: 12,
        }),
      ).rejects.toThrow(ForbiddenException);

      // Creator Pro plan allowed to persist and clear with Prisma.DbNull
      prisma.subscription.findFirst.mockResolvedValue({
        plan: { code: 'PRO', features: { customThemes: true } },
      });
      prisma.customTheme.upsert.mockImplementation(
        ({ create }: { create: Record<string, unknown> }) => Promise.resolve(create),
      );

      const saved = await service.upsertCustomTheme(mockProfile.id, mockProfile.userId, {
        bgType: 'SOLID',
        bgValue: '#09090b',
        proWidgets: {
          ...DEFAULT_PRO_WIDGETS_CONFIG,
          contactCta: {
            enabled: true,
            preset: 'whatsapp',
            headline: 'Chat with me',
            sublabel: 'Fast response',
            buttonLabel: 'Open WhatsApp',
            href: 'https://wa.me/15551234567',
            placement: 'floating',
            pulseGlow: true,
          },
        },
        btnStyle: 'FILLED',
        btnColor: '#18181b',
        btnTextColor: '#fafafa',
        fontFamily: 'Geist',
        textColor: '#fafafa',
        btnRadius: 12,
      });
      expect((saved.proWidgets as { contactCta?: { enabled?: boolean } })?.contactCta?.enabled).toBe(
        true,
      );

      const cleared = await service.upsertCustomTheme(mockProfile.id, mockProfile.userId, {
        bgType: 'SOLID',
        bgValue: '#09090b',
        proWidgets: null,
        btnStyle: 'FILLED',
        btnColor: '#18181b',
        btnTextColor: '#fafafa',
        fontFamily: 'Geist',
        textColor: '#fafafa',
        btnRadius: 12,
      });
      expect(cleared.proWidgets).toBe(Prisma.DbNull);
    });
  });
});
