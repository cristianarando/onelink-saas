import { z } from 'zod';

// ============================================================================
// Constants & Reserved Keywords
// ============================================================================

export const RESERVED_USERNAMES = [
  'admin',
  'administrator',
  'analytics',
  'api',
  'app',
  'appearance',
  'auth',
  'billing',
  'control',
  'dashboard',
  'dev',
  'docs',
  'explore',
  'graphql',
  'health',
  'help',
  'home',
  'legal',
  'links',
  'login',
  'logout',
  'mail',
  'moderation',
  'oauth',
  'onboarding',
  'pricing',
  'privacy',
  'profile',
  'register',
  'root',
  'security',
  'sentinel',
  'settings',
  'share',
  'signin',
  'signout',
  'signup',
  'status',
  'studio',
  'support',
  'system',
  'terms',
  'themes',
  'user',
  'webhook',
  'webhooks',
  'www',
] as const;

export const USERNAME_REGEX = /^[a-z0-9_-]{3,30}$/;

export const UsernameFieldSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, 'Username must be at least 3 characters')
  .max(30, 'Username cannot exceed 30 characters')
  .regex(USERNAME_REGEX, 'Username can only contain lowercase letters, numbers, hyphens, and underscores')
  .refine(
    (val) => !RESERVED_USERNAMES.includes(val as (typeof RESERVED_USERNAMES)[number]),
    { message: 'This username is reserved by the platform' }
  );

// ============================================================================
// Auth Schemas
// ============================================================================

export const RegisterSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(100, 'Password is too long'),
  username: UsernameFieldSchema,
  name: z.string().min(1).max(100).optional(),
});

export const LoginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

export type RegisterInput = z.infer<typeof RegisterSchema>;
export type LoginInput = z.infer<typeof LoginSchema>;

// ============================================================================
// Profile Schemas
// ============================================================================

export const UpdateProfileSchema = z.object({
  username: UsernameFieldSchema.optional(),
  title: z.string().max(100, 'Title is too long').nullable().optional(),
  bio: z.string().max(500, 'Bio is too long').nullable().optional(),
  avatarUrl: z.string().max(2000, 'Avatar URL too long').nullable().optional(),
  ogImageUrl: z.string().max(2000, 'OG image URL too long').nullable().optional(),
  themeId: z.string().uuid().nullable().optional(),
  isPublished: z.boolean().optional(),
  seoTitle: z.string().max(60).nullable().optional(),
  seoDesc: z.string().max(160).nullable().optional(),
  searchIndexing: z.boolean().optional(),
  vcardEnabled: z.boolean().optional(),
});

export type UpdateProfileInput = z.infer<typeof UpdateProfileSchema>;

// ============================================================================
// Theme & Custom Theme Schemas
// ============================================================================

export const BgTypeEnum = z.enum(['SOLID', 'GRADIENT', 'IMAGE']);
export type BgType = z.infer<typeof BgTypeEnum>;

export const BtnStyleEnum = z.enum(['FILLED', 'OUTLINE', 'SHADOW', 'ROUNDED', 'GLASS']);
export type BtnStyle = z.infer<typeof BtnStyleEnum>;

export const BgPatternEnum = z.enum(['MINIMAL', 'AURORA', 'GRID', 'DOTS', 'CONTOUR']);
export type BgPattern = z.infer<typeof BgPatternEnum>;

export const CardSurfaceStyleEnum = z.enum([
  'DEFAULT',
  'GLASS',
  'BORDERED',
  'MINIMAL',
  'NEO_BRUTALIST',
  'KINETIC_SLASH',
]);
export type CardSurfaceStyle = z.infer<typeof CardSurfaceStyleEnum>;

export const ParticleEffectEnum = z.enum([
  'NONE',
  'EMBERS',
  'STARFIELD',
  'SNOW',
  'MATRIX',
]);
export type ParticleEffect = z.infer<typeof ParticleEffectEnum>;

export const TitleEffectEnum = z.enum([
  'STATIC',
  'TYPEWRITER',
  'GLOW',
  'SHIMMER',
]);
export type TitleEffect = z.infer<typeof TitleEffectEnum>;

export const HeroStyleEnum = z.enum(['COMPACT', 'FULL_BLEED']);
export type HeroStyle = z.infer<typeof HeroStyleEnum>;

export const SocialChipsStyleEnum = z.enum([
  'DEFAULT',
  'KINETIC_STATIC',
  'KINETIC_WAVE',
]);
export type SocialChipsStyle = z.infer<typeof SocialChipsStyleEnum>;

export const ProfileLayoutModeEnum = z.enum([
  'CLASSIC',
  'BENTO',
  'GROUPED',
  'LIST',
]);
export type ProfileLayoutMode = z.infer<typeof ProfileLayoutModeEnum>;

export const HeroArtworkEnum = z.enum([
  'none',
  'kerr-black-hole',
  'onelink-architecture',
  'insidelink-network',
  'portfolio-constellation',
  'fluenttube-waveform',
  'abstract-orbital',
  'abstract-nodes',
  'abstract-grid',
]);
export type HeroArtworkId = z.infer<typeof HeroArtworkEnum>;

// ============================================================================
// Pro Widgets Suite Contracts (Audio, Metric Presence, Teasers, Contact CTA)
// ============================================================================

export const TeaserTintEnum = z.enum([
  'accent',
  'ember',
  'crimson',
  'cyan',
  'emerald',
  'neutral',
]);
export type TeaserTint = z.infer<typeof TeaserTintEnum>;

export const ContactCtaPresetEnum = z.enum([
  'whatsapp',
  'calcom',
  'calendly',
  'telegram',
  'email',
  'custom',
]);
export type ContactCtaPreset = z.infer<typeof ContactCtaPresetEnum>;

export const GITHUB_WIDGET_TARGET_REGEX =
  /^[a-zA-Z0-9-]{1,39}(?:\/[a-zA-Z0-9._-]{1,100})?$/;

function isSafeHttpUrlNoCreds(raw: string): boolean {
  try {
    const parsed = new URL(raw.trim());
    return (
      (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
      !parsed.username &&
      !parsed.password
    );
  } catch {
    return false;
  }
}

export function isSafeContactCtaHref(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'mailto:') {
      return Boolean(parsed.pathname && parsed.pathname.includes('@'));
    }
    return (
      (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
      !parsed.username &&
      !parsed.password
    );
  } catch {
    return false;
  }
}

const emptyStrToNull = (val: unknown): unknown =>
  typeof val === 'string' && val.trim() === '' ? null : val;

const NullableSafeHttpUrlSchema = z.preprocess(
  emptyStrToNull,
  z
    .string()
    .trim()
    .max(500)
    .refine(isSafeHttpUrlNoCreds, 'Must be a credential-free http(s):// URL')
    .nullable(),
);

const NullableSafeContactHrefSchema = z.preprocess(
  emptyStrToNull,
  z
    .string()
    .trim()
    .max(500)
    .refine(
      isSafeContactCtaHref,
      'Must be a valid http(s)://, mailto:, or relative /path URL',
    )
    .nullable(),
);

const NullableGitHubTargetSchema = z.preprocess(
  emptyStrToNull,
  z
    .string()
    .trim()
    .max(140)
    .refine(
      (val) => GITHUB_WIDGET_TARGET_REGEX.test(val),
      'Must be a GitHub username or owner/repo',
    )
    .nullable(),
);

export const ProWidgetsConfigSchema = z.object({
  audio: z
    .object({
      enabled: z.boolean().default(false),
      title: z.string().trim().max(80).default('Ambient Focus Mix'),
      artist: z.preprocess(
        emptyStrToNull,
        z.string().trim().max(80).nullable().default(null),
      ),
      sourceUrl: NullableSafeHttpUrlSchema.default(null),
      coverUrl: NullableSafeHttpUrlSchema.default(null),
    })
    .default({
      enabled: false,
      title: 'Ambient Focus Mix',
      artist: null,
      sourceUrl: null,
      coverUrl: null,
    }),
  metricTile: z
    .object({
      enabled: z.boolean().default(false),
      showLiveStats: z.boolean().default(true),
      showPresence: z.boolean().default(true),
      presenceText: z.preprocess(
        emptyStrToNull,
        z.string().trim().max(64).nullable().default(null),
      ),
      customLabel: z.preprocess(
        emptyStrToNull,
        z.string().trim().max(48).nullable().default(null),
      ),
      customValue: z.preprocess(
        emptyStrToNull,
        z.string().trim().max(32).nullable().default(null),
      ),
      customDelta: z.preprocess(
        emptyStrToNull,
        z.string().trim().max(32).nullable().default(null),
      ),
      githubTarget: NullableGitHubTargetSchema.default(null),
    })
    .default({
      enabled: false,
      showLiveStats: true,
      showPresence: true,
      presenceText: null,
      customLabel: null,
      customValue: null,
      customDelta: null,
      githubTarget: null,
    }),
  teaser: z
    .object({
      enabledEverywhere: z.boolean().default(false),
      tint: TeaserTintEnum.default('accent'),
    })
    .default({
      enabledEverywhere: false,
      tint: 'accent',
    }),
  contactCta: z
    .object({
      enabled: z.boolean().default(false),
      preset: ContactCtaPresetEnum.default('calcom'),
      headline: z.string().trim().max(100).default('Book a 1:1 discovery call'),
      sublabel: z.preprocess(
        emptyStrToNull,
        z.string().trim().max(140).nullable().default(null),
      ),
      buttonLabel: z.string().trim().max(40).default('Schedule Call'),
      href: NullableSafeContactHrefSchema.default(null),
      placement: z.enum(['inline', 'floating']).default('inline'),
      pulseGlow: z.boolean().default(true),
    })
    .default({
      enabled: false,
      preset: 'calcom',
      headline: 'Book a 1:1 discovery call',
      sublabel: null,
      buttonLabel: 'Schedule Call',
      href: null,
      placement: 'inline',
      pulseGlow: true,
    }),
});

export type ProWidgetsConfig = z.infer<typeof ProWidgetsConfigSchema>;

export const DEFAULT_PRO_WIDGETS_CONFIG: ProWidgetsConfig =
  ProWidgetsConfigSchema.parse({});

export function sanitizeProWidgetsConfig(raw: unknown): ProWidgetsConfig {
  if (raw == null) return DEFAULT_PRO_WIDGETS_CONFIG;
  const parsed = ProWidgetsConfigSchema.safeParse(raw);
  return parsed.success ? parsed.data : DEFAULT_PRO_WIDGETS_CONFIG;
}

export function hasActiveProWidgets(
  raw: ProWidgetsConfig | null | undefined,
): boolean {
  if (!raw) return false;
  return Boolean(
    raw.audio?.enabled ||
      raw.metricTile?.enabled ||
      raw.teaser?.enabledEverywhere ||
      (raw.teaser?.tint && raw.teaser.tint !== 'accent') ||
      raw.contactCta?.enabled,
  );
}

export type ParsedAudioWidgetSource =
  | {
      kind: 'spotify';
      embedUrl: string;
      originalUrl: string;
      label: string;
    }
  | {
      kind: 'soundcloud';
      embedUrl: string;
      originalUrl: string;
      label: string;
    }
  | {
      kind: 'direct-audio';
      audioUrl: string;
      format: string;
    };

const AUDIO_FILE_EXT_REGEX = /\.(mp3|ogg|wav|m4a|aac|flac|webm)(?:[?#].*)?$/i;

export function parseAudioWidgetSource(
  rawUrl?: string | null,
): ParsedAudioWidgetSource | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed || !isSafeHttpUrlNoCreds(trimmed)) return null;

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');

    if (host === 'open.spotify.com') {
      const match = parsed.pathname.match(
        /^\/(?:intl-[a-z-]+\/)?(track|album|playlist|episode|show)\/([a-zA-Z0-9]+)/i,
      );
      if (match) {
        const kind = match[1]!.toLowerCase();
        const id = match[2]!;
        return {
          kind: 'spotify',
          embedUrl: `https://open.spotify.com/embed/${kind}/${id}?utm_source=generator&theme=0`,
          originalUrl: parsed.toString(),
          label: `Spotify ${kind}`,
        };
      }
      return null;
    }

    if (host === 'soundcloud.com' || host === 'm.soundcloud.com') {
      const segments = parsed.pathname.split('/').filter(Boolean);
      if (segments.length >= 1) {
        return {
          kind: 'soundcloud',
          embedUrl: `https://w.soundcloud.com/player/?url=${encodeURIComponent(
            parsed.toString(),
          )}&color=%2310b981&auto_play=false&hide_related=true&show_comments=false&show_user=true&show_reposts=false&show_teaser=false`,
          originalUrl: parsed.toString(),
          label: 'SoundCloud',
        };
      }
      return null;
    }

    const extMatch = parsed.pathname.match(AUDIO_FILE_EXT_REGEX);
    return {
      kind: 'direct-audio',
      audioUrl: parsed.toString(),
      format: extMatch ? extMatch[1]!.toUpperCase() : 'AUDIO',
    };
  } catch {
    return null;
  }
}

export interface PublicProfileMetrics {
  totalClicks: number;
  activeLinksCount: number;
  hubCount: number;
  dailySeries7d: number[];
}

export const UpdateCustomThemeSchema = z
  .object({
    bgType: BgTypeEnum.default('SOLID'),
    bgValue: z.string().min(1, 'Background value is required').max(1500),
    bgPattern: BgPatternEnum.default('MINIMAL'),
    bgScrimOpacity: z.number().int().min(0).max(95).default(62),
    bgBlur: z.number().int().min(0).max(24).default(0),
    cardStyle: CardSurfaceStyleEnum.default('DEFAULT'),
    heroArtwork: HeroArtworkEnum.nullable().optional(),
    accentColor: z
      .string()
      .regex(/^#[0-9a-fA-F]{6}$/, 'Accent color must be a 6-digit HEX color')
      .nullable()
      .optional(),
    particleEffect: ParticleEffectEnum.default('NONE'),
    titleEffect: TitleEffectEnum.default('STATIC'),
    heroStyle: HeroStyleEnum.default('COMPACT'),
    heroBannerUrl: z.string().max(500).nullable().optional(),
    socialStyle: SocialChipsStyleEnum.default('DEFAULT'),
    scrollAutoActivate: z.boolean().default(false),
    stickyMobileBar: z.boolean().default(false),
    layoutMode: ProfileLayoutModeEnum.default('CLASSIC'),
    enablePublicFilters: z.boolean().default(false),
    proWidgets: ProWidgetsConfigSchema.nullable().optional(),
    btnStyle: BtnStyleEnum.default('FILLED'),
    btnColor: z.string().min(1, 'Button color is required'),
    btnTextColor: z.string().min(1, 'Button text color is required'),
    fontFamily: z.string().default('Inter'),
    textColor: z.string().default('#000000'),
    btnRadius: z.number().int().min(0).max(9999).default(8),
  })
  .superRefine((val, ctx) => {
    const raw = val.bgValue.trim();
    const lower = raw.toLowerCase();
    if (
      /[;{}]/.test(raw) ||
      lower.includes('expression(') ||
      lower.includes('@import') ||
      lower.includes('javascript:') ||
      lower.includes('data:')
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['bgValue'],
        message: 'Background value contains unsafe CSS characters or directives',
      });
      return;
    }
    if (lower.includes('url(') && val.bgType !== 'IMAGE') {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['bgValue'],
        message: 'url() is only allowed when bgType is IMAGE',
      });
      return;
    }
    if (val.bgType === 'IMAGE') {
      try {
        const parsed = new URL(raw);
        if (parsed.protocol !== 'https:' || parsed.username || parsed.password) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['bgValue'],
            message: 'Background image URL must be a credential-free https:// URL',
          });
        }
      } catch {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['bgValue'],
          message: 'Background image URL must be a valid https:// URL',
        });
      }
    }
    if (val.heroBannerUrl && val.heroBannerUrl.trim().length > 0) {
      const bannerRaw = val.heroBannerUrl.trim();
      const bannerLower = bannerRaw.toLowerCase();
      if (
        /[;{}]/.test(bannerRaw) ||
        bannerLower.includes('expression(') ||
        bannerLower.includes('@import') ||
        bannerLower.includes('javascript:') ||
        bannerLower.includes('data:')
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['heroBannerUrl'],
          message: 'Hero banner URL contains unsafe characters or directives',
        });
        return;
      }
      try {
        const parsedBanner = new URL(bannerRaw);
        if (
          parsedBanner.protocol !== 'https:' ||
          parsedBanner.username ||
          parsedBanner.password
        ) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['heroBannerUrl'],
            message: 'Hero banner URL must be a credential-free https:// URL',
          });
        }
      } catch {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['heroBannerUrl'],
          message: 'Hero banner URL must be a valid https:// URL',
        });
      }
    }
  });

export type UpdateCustomThemeInput = z.infer<typeof UpdateCustomThemeSchema>;

// ============================================================================
// Social Links Schemas
// ============================================================================

export const SocialPlatformEnum = z.enum([
  'INSTAGRAM',
  'TIKTOK',
  'YOUTUBE',
  'TWITTER',
  'FACEBOOK',
  'LINKEDIN',
  'GITHUB',
  'TWITCH',
  'DISCORD',
  'SPOTIFY',
  'APPLEMUSIC',
  'WEBSITE',
  'EMAIL',
]);
export type SocialPlatform = z.infer<typeof SocialPlatformEnum>;

export const CreateSocialLinkSchema = z.object({
  platform: SocialPlatformEnum,
  url: z.string().min(1, 'URL or account handle is required'),
  position: z.number().int().min(0).optional(),
  isActive: z.boolean().default(true),
});

export const UpdateSocialLinkSchema = CreateSocialLinkSchema.partial();

export const ReorderSocialLinksSchema = z.object({
  items: z.array(
    z.object({
      id: z.string().uuid(),
      position: z.number().int().min(0),
    })
  ),
});

export type CreateSocialLinkInput = z.infer<typeof CreateSocialLinkSchema>;
export type UpdateSocialLinkInput = z.infer<typeof UpdateSocialLinkSchema>;
export type ReorderSocialLinksInput = z.infer<typeof ReorderSocialLinksSchema>;

// ============================================================================
// Link Schemas
// ============================================================================

export const LinkTypeEnum = z.enum(['LINK', 'HEADER', 'DIVIDER', 'DONATION', 'NOTE', 'EMBED', 'HUB']);

export const SmartRoutingDeviceEnum = z.enum(['mobile', 'desktop', 'tablet']);
export type SmartRoutingDevice = z.infer<typeof SmartRoutingDeviceEnum>;

export const SmartRoutingOsEnum = z.enum(['iOS', 'Android', 'Windows', 'macOS', 'Linux']);
export type SmartRoutingOs = z.infer<typeof SmartRoutingOsEnum>;

const CredentialFreeHttpUrlSchema = z
  .string()
  .trim()
  .url('Must be a valid URL')
  .refine((url) => {
    try {
      const parsed = new URL(url);
      return (
        (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
        !parsed.username &&
        !parsed.password
      );
    } catch {
      return false;
    }
  }, 'Only credential-free http:// or https:// URLs are allowed');

export const SmartRoutingRuleSchema = z.object({
  id: z.string().trim().min(1).max(64),
  label: z.string().trim().max(80).nullable().optional(),
  destinationUrl: CredentialFreeHttpUrlSchema,
  countries: z
    .array(
      z
        .string()
        .trim()
        .length(2)
        .transform((code) => code.toUpperCase())
    )
    .max(50)
    .optional(),
  languages: z
    .array(
      z
        .string()
        .trim()
        .min(2)
        .max(16)
        .transform((lang) => lang.toLowerCase())
    )
    .max(25)
    .optional(),
  devices: z.array(SmartRoutingDeviceEnum).max(3).optional(),
  os: z.array(SmartRoutingOsEnum).max(5).optional(),
});
export type SmartRoutingRule = z.infer<typeof SmartRoutingRuleSchema>;

export const SmartRoutingRulesSchema = z.array(SmartRoutingRuleSchema).max(12);

export interface SmartRoutingContext {
  country?: string | null;
  acceptLanguage?: string | null;
  language?: string | null;
  device?: string | null;
  os?: string | null;
}

/**
 * Extracts ordered language preference groups (each `[fullTag, primarySubtag]`)
 * sorted descending by RFC 9110 `q` quality weights.
 */
export function extractOrderedLanguagePreferences(
  acceptLanguage?: string | null,
  explicitLanguage?: string | null
): string[][] {
  const groups: string[][] = [];
  const seenKeys = new Set<string>();

  const pushTag = (rawTag: string) => {
    const clean = rawTag.trim().toLowerCase();
    if (!clean || clean === '*' || clean.length < 2) return;
    if (!/^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/i.test(clean)) return;
    const candidates = [clean];
    const primary = clean.split('-')[0];
    if (primary && primary.length >= 2 && primary !== clean) {
      candidates.push(primary);
    }
    const key = candidates.join('|');
    if (seenKeys.has(key)) return;
    seenKeys.add(key);
    groups.push(candidates);
  };

  if (acceptLanguage) {
    const weighted = acceptLanguage
      .split(',')
      .map((entry, index) => {
        const [rawTag = '', ...params] = entry.split(';');
        const qParam = params.find((p) => p.trim().toLowerCase().startsWith('q='));
        let q = 1;
        if (qParam) {
          const parsedQ = Number(qParam.split('=')[1]?.trim());
          if (!Number.isNaN(parsedQ) && Number.isFinite(parsedQ)) {
            q = Math.max(0, Math.min(1, parsedQ));
          }
        }
        return { rawTag, q, index };
      })
      .filter((item) => item.q > 0)
      .sort((a, b) => b.q - a.q || a.index - b.index);

    for (const item of weighted) {
      pushTag(item.rawTag);
    }
  }

  if (explicitLanguage) {
    pushTag(explicitLanguage);
  }

  return groups;
}

function isSafeRoutingDestination(url: string): boolean {
  try {
    const parsed = new URL(url);
    return (
      (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
      !parsed.username &&
      !parsed.password
    );
  } catch {
    return false;
  }
}

/**
 * Pure deterministic smart-routing evaluator shared between NestJS redirect resolution
 * and the Studio Live Simulator.
 */
export function evaluateSmartRouting(
  rules: readonly SmartRoutingRule[] | null | undefined,
  fallbackUrl: string,
  context: SmartRoutingContext
): { destinationUrl: string; matchedRule: SmartRoutingRule | null } {
  if (!rules || rules.length === 0) {
    return { destinationUrl: fallbackUrl, matchedRule: null };
  }

  const country = context.country?.trim().toUpperCase() || null;
  const device = context.device?.trim().toLowerCase() || null;
  const os = context.os?.trim().toLowerCase() || null;
  const languageGroups = extractOrderedLanguagePreferences(
    context.acceptLanguage,
    context.language
  );

  for (const rule of rules) {
    if (!isSafeRoutingDestination(rule.destinationUrl)) continue;

    if (rule.countries && rule.countries.length > 0) {
      if (!country || !rule.countries.includes(country)) continue;
    }

    if (rule.languages && rule.languages.length > 0) {
      const normalizedTargets = rule.languages.map((l) => l.toLowerCase());
      const matchesLanguage = languageGroups.some((group) =>
        group.some((candidate) => normalizedTargets.includes(candidate))
      );
      if (!matchesLanguage) continue;
    }

    if (rule.devices && rule.devices.length > 0) {
      if (!device || !rule.devices.some((d) => d.toLowerCase() === device)) continue;
    }

    if (rule.os && rule.os.length > 0) {
      if (!os || !rule.os.some((entry) => entry.toLowerCase() === os)) continue;
    }

    return { destinationUrl: rule.destinationUrl, matchedRule: rule };
  }

  return { destinationUrl: fallbackUrl, matchedRule: null };
}

export const HubSubLinkSchema = z.object({
  id: z.string().trim().min(1).max(40),
  label: z.string().trim().min(1).max(80),
  sublabel: z.string().trim().max(120).nullable().optional(),
  url: CredentialFreeHttpUrlSchema,
  variant: z.enum(['primary', 'secondary', 'outline']).default('secondary'),
});
export type HubSubLink = z.infer<typeof HubSubLinkSchema>;

export const HubGalleryItemSchema = z.object({
  id: z.string().trim().min(1).max(40),
  imageUrl: CredentialFreeHttpUrlSchema,
  caption: z.string().trim().max(160).nullable().optional(),
});
export type HubGalleryItem = z.infer<typeof HubGalleryItemSchema>;

export const HubConfigSchema = z.object({
  eyebrow: z.string().trim().max(60).nullable().optional(),
  summary: z.string().trim().max(1200).nullable().optional(),
  coverImageUrl: CredentialFreeHttpUrlSchema.nullable().optional(),
  heroArtwork: HeroArtworkEnum.nullable().optional(),
  codeTitle: z.string().trim().max(80).nullable().optional(),
  codeLanguage: z.string().trim().max(24).nullable().optional(),
  codeText: z.string().max(1500).nullable().optional(),
  youtubeUrl: CredentialFreeHttpUrlSchema.nullable().optional(),
  subLinks: z.array(HubSubLinkSchema).max(12).default([]),
  gallery: z.array(HubGalleryItemSchema).max(8).default([]),
});
export type HubConfig = z.infer<typeof HubConfigSchema>;

export const BulkLinkActionSchema = z.object({
  linkIds: z.array(z.string().uuid()).min(1, 'Select at least one link').max(100),
  action: z.enum(['ACTIVATE', 'PAUSE', 'DELETE']),
});
export type BulkLinkActionInput = z.infer<typeof BulkLinkActionSchema>;

export const HealthCheckLinksSchema = z.object({
  linkIds: z.array(z.string().uuid()).max(25).optional(),
});
export type HealthCheckLinksInput = z.infer<typeof HealthCheckLinksSchema>;

const HUB_SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Validates whether a raw string represents a valid internet web URL with a legitimate domain.
 * Rejects bare text like "asdfasdf", strings without dots/TLDs, and invalid protocols.
 */
export function isValidWebUrl(raw?: string | null): boolean {
  if (!raw || typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (trimmed === '#' || trimmed === '') return false;

  const withProto =
    trimmed.startsWith('http://') || trimmed.startsWith('https://')
      ? trimmed
      : `https://${trimmed}`;

  try {
    const parsed = new URL(withProto);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return false;
    }
    const host = parsed.hostname;
    if (!host) return false;

    // Localhost or IPv4/IPv6 loopback for development
    if (host === 'localhost' || host === '127.0.0.1' || host === '[::1]') return true;

    // Standard IPv4 address (e.g. 192.168.1.1)
    if (/^(\d{1,3}\.){3}\d{1,3}$/.test(host)) return true;

    // Valid domain must contain at least one dot separating name and TLD (>=2 characters)
    const parts = host.split('.');
    if (parts.length < 2) return false;
    const tld = parts[parts.length - 1];
    if (!tld || tld.length < 2) return false;

    return true;
  } catch {
    return false;
  }
}

export const CreateLinkSchema = z
  .object({
    title: z.string().min(1, 'Title is required').max(200, 'Title is too long'),
    url: z.string().max(2048).nullable().optional(),
    content: z.string().max(5000).nullable().optional(),
    type: LinkTypeEnum.default('LINK'),
    thumbnailUrl: z.string().max(2048).nullable().optional(),
    badge: z.string().max(50).nullable().optional(),
    isActive: z.boolean().default(true),
    isFeatured: z.boolean().default(false),
    category: z.string().trim().max(40).nullable().optional(),
    tags: z
      .array(
        z
          .string()
          .trim()
          .min(1)
          .max(30)
          .transform((t) => t.toLowerCase())
      )
      .max(10)
      .default([]),
    colSpan: z.union([z.literal(1), z.literal(2)]).default(1),
    routingRules: SmartRoutingRulesSchema.nullable().optional(),
    hubSlug: z
      .string()
      .trim()
      .toLowerCase()
      .regex(HUB_SLUG_REGEX, 'HUB slug can only contain lowercase letters, numbers, and hyphens')
      .max(80)
      .nullable()
      .optional(),
    hubConfig: HubConfigSchema.nullable().optional(),
    // Scheduling (Creator Pro)
    startsAt: z.string().datetime().nullable().optional(),
    expiresAt: z.string().datetime().nullable().optional(),
    // Security & Compliance (Enterprise)
    isPasswordProtected: z.boolean().default(false),
    password: z.string().max(100).nullable().optional(),
    isAgeRestricted: z.boolean().default(false),
  })
  .refine(
    (data) => {
      // For standard links, embeds, and donation tips, a valid web URL with a domain is strictly required
      if (data.type === 'LINK' || data.type === 'DONATION' || data.type === 'EMBED') {
        return Boolean(data.url && isValidWebUrl(data.url));
      }
      return true;
    },
    {
      message:
        'A valid web URL is required (e.g. https://example.com or youtube.com/@channel). Plain text is not allowed.',
      path: ['url'],
    }
  );

export const UpdateLinkSchema = z
  .object({
    title: z.string().min(1, 'Title is required').max(200, 'Title is too long').optional(),
    url: z.string().max(2048).nullable().optional(),
    content: z.string().max(5000).nullable().optional(),
    type: LinkTypeEnum.optional(),
    thumbnailUrl: z.string().max(2048).nullable().optional(),
    badge: z.string().max(50).nullable().optional(),
    isActive: z.boolean().optional(),
    isFeatured: z.boolean().optional(),
    category: z.string().trim().max(40).nullable().optional(),
    tags: z
      .array(
        z
          .string()
          .trim()
          .min(1)
          .max(30)
          .transform((t) => t.toLowerCase())
      )
      .max(10)
      .optional(),
    colSpan: z.union([z.literal(1), z.literal(2)]).optional(),
    routingRules: SmartRoutingRulesSchema.nullable().optional(),
    hubSlug: z
      .string()
      .trim()
      .toLowerCase()
      .regex(HUB_SLUG_REGEX, 'HUB slug can only contain lowercase letters, numbers, and hyphens')
      .max(80)
      .nullable()
      .optional(),
    hubConfig: HubConfigSchema.nullable().optional(),
    startsAt: z.string().datetime().nullable().optional(),
    expiresAt: z.string().datetime().nullable().optional(),
    isPasswordProtected: z.boolean().optional(),
    password: z.string().max(100).nullable().optional(),
    isAgeRestricted: z.boolean().optional(),
  })
  .refine(
    (data) => {
      if (data.type === 'HEADER' || data.type === 'DIVIDER' || data.type === 'NOTE' || data.type === 'HUB') {
        return true;
      }
      if (
        data.url !== undefined &&
        (data.type === 'LINK' || data.type === 'DONATION' || data.type === 'EMBED')
      ) {
        return Boolean(data.url && isValidWebUrl(data.url));
      }
      if (!data.type && data.url !== undefined && data.url !== null && data.url !== '#') {
        return isValidWebUrl(data.url);
      }
      return true;
    },
    {
      message:
        'A valid web URL is required (e.g. https://example.com or youtube.com/@channel). Plain text is not allowed.',
      path: ['url'],
    }
  );

export const ImportProfileSnapshotSchema = z.object({
  mode: z.enum(['MERGE', 'REPLACE']).default('MERGE'),
  title: z.string().max(100).nullable().optional(),
  bio: z.string().max(500).nullable().optional(),
  seoTitle: z.string().max(60).nullable().optional(),
  seoDesc: z.string().max(160).nullable().optional(),
  searchIndexing: z.boolean().optional(),
  vcardEnabled: z.boolean().optional(),
  customTheme: UpdateCustomThemeSchema.nullable().optional(),
  links: z
    .array(
      z.object({
        title: z.string().min(1).max(200),
        url: z.string().max(2048).nullable().optional(),
        content: z.string().max(5000).nullable().optional(),
        type: LinkTypeEnum.default('LINK'),
        thumbnailUrl: z.string().max(2048).nullable().optional(),
        badge: z.string().max(50).nullable().optional(),
        isActive: z.boolean().optional(),
        isFeatured: z.boolean().optional(),
        startsAt: z.string().nullable().optional(),
        expiresAt: z.string().nullable().optional(),
        isAgeRestricted: z.boolean().optional(),
      })
    )
    .max(100)
    .optional(),
  socialLinks: z
    .array(
      z.object({
        platform: SocialPlatformEnum,
        url: z.string().min(1).max(2048),
        isActive: z.boolean().optional(),
      })
    )
    .max(20)
    .optional(),
});
export type ImportProfileSnapshotInput = z.infer<typeof ImportProfileSnapshotSchema>;

export const ExtractUrlMetadataSchema = z.object({
  url: z
    .string()
    .min(1, 'URL is required')
    .max(2048, 'URL is too long')
    .refine((val) => isValidWebUrl(val), {
      message: 'Must be a valid web URL with a domain.',
    }),
});
export type ExtractUrlMetadataInput = z.infer<typeof ExtractUrlMetadataSchema>;

export const UnlockLinkSchema = z.object({
  password: z.string().min(1, 'PIN or password is required').max(100),
});
export type UnlockLinkInput = z.infer<typeof UnlockLinkSchema>;

export const ReorderLinksSchema = z.object({
  items: z.array(
    z.object({
      id: z.string().uuid(),
      position: z.number().int().min(0),
    })
  ),
});

export type CreateLinkInput = z.infer<typeof CreateLinkSchema>;
export type UpdateLinkInput = z.infer<typeof UpdateLinkSchema>;
export type ReorderLinksInput = z.infer<typeof ReorderLinksSchema>;

// ============================================================================
// Click Event Tracking Payload (Client Beacon)
// ============================================================================

export const TrackClickSchema = z.object({
  linkId: z.string().uuid(),
  profileId: z.string().uuid(),
  referrer: z.string().max(500).optional(),
});

export const TrackPageViewSchema = z.object({
  profileId: z.string().uuid(),
  referrer: z.string().max(500).optional(),
});

export type TrackClickInput = z.infer<typeof TrackClickSchema>;
export type TrackPageViewInput = z.infer<typeof TrackPageViewSchema>;

// ============================================================================
// OneLink Sentinel AI & Security Schemas
// ============================================================================

export const RoleEnum = z.enum(['CREATOR', 'SUPER_ADMIN', 'OWNER']);
export type Role = z.infer<typeof RoleEnum>;

export const ThreatTypeEnum = z.enum(['PHISHING', 'MALWARE', 'CRYPTO_DRAINER', 'SPAM']);
export type ThreatType = z.infer<typeof ThreatTypeEnum>;

export const SecurityFlagStatusEnum = z.enum([
  'BLOCKED_AUTO',
  'PENDING_REVIEW',
  'RESOLVED_BENIGN',
  'BANNED',
]);
export type SecurityFlagStatus = z.infer<typeof SecurityFlagStatusEnum>;

export const UpdateThreatStatusSchema = z.object({
  status: SecurityFlagStatusEnum,
  notes: z.string().max(1000).optional(),
});
export type UpdateThreatStatusInput = z.infer<typeof UpdateThreatStatusSchema>;

export const SuspendUserSchema = z.object({
  isBanned: z.boolean(),
  reason: z.string().trim().min(3, 'Moderation reason is required (min 3 characters)').max(500),
});
export type SuspendUserInput = z.infer<typeof SuspendUserSchema>;

export const UpdateUserRoleSchema = z.object({
  role: RoleEnum,
});
export type UpdateUserRoleInput = z.infer<typeof UpdateUserRoleSchema>;

export const EvaluateUrlSchema = z.object({
  url: z
    .string()
    .min(1, 'URL is required')
    .refine((val) => isValidWebUrl(val), {
      message: 'Must be a valid web URL with a domain (e.g. https://example.com). Plain text is not allowed.',
    }),
});
export type EvaluateUrlInput = z.infer<typeof EvaluateUrlSchema>;

export const CreateBlocklistSchema = z.object({
  domainPattern: z.string().min(3, 'Domain pattern must be at least 3 characters'),
  reason: z.string().min(3, 'Reason is required').max(500),
});
export type CreateBlocklistInput = z.infer<typeof CreateBlocklistSchema>;

// ============================================================================
// SaaS Owner & Billing Schemas
// ============================================================================

export const UpdatePlanSchema = z.object({
  priceCents: z.number().int().min(0).optional(),
  features: z.record(z.any()).optional(),
  isActive: z.boolean().optional(),
});
export type UpdatePlanInput = z.infer<typeof UpdatePlanSchema>;

export const PlanIntervalEnum = z.enum(['MONTHLY', 'YEARLY']);
export type PlanInterval = z.infer<typeof PlanIntervalEnum>;

export const CreateCheckoutSessionSchema = z.object({
  planCode: z.string().min(1, 'Plan code is required'),
  interval: PlanIntervalEnum.default('MONTHLY'),
  successUrl: z.string().url().optional(),
  cancelUrl: z.string().url().optional(),
});
export type CreateCheckoutSessionInput = z.infer<typeof CreateCheckoutSessionSchema>;

export const InviteCollaboratorSchema = z.object({
  email: z.string().email('Invalid email address'),
  name: z.string().min(1, 'Name is required').max(100),
  role: z.string().min(1, 'Role is required'),
});
export type InviteCollaboratorInput = z.infer<typeof InviteCollaboratorSchema>;

export const UpdateTeamMemberRoleSchema = z.object({
  role: z.string().min(1, 'Role is required'),
});
export type UpdateTeamMemberRoleInput = z.infer<typeof UpdateTeamMemberRoleSchema>;

export interface PlanFeatures {
  maxLinks: number;
  customDomains: boolean;
  removeBranding: boolean;
  customThemes: boolean;
  analyticsRetentionDays: number;
  directMonetizationFeePercent: number;
  scheduledLinks: boolean;
  passwordProtection: boolean;
  ageRestriction: boolean;
  analyticsExport: boolean;
  webhooks: boolean;
  teamSeats: number;
  desktopBento: boolean;
  maxRoutingRules: number;
  hubLandings: boolean;
  linkHealthMonitor: boolean;
  heatmap90d: boolean;
}

export interface CanonicalPlan {
  id: string;
  code: 'FREE' | 'PRO' | 'ENTERPRISE';
  name: string;
  monthlyPriceCents: number;
  yearlyPriceCents: number;
  features: PlanFeatures;
}

export const CANONICAL_PLANS: Record<'FREE' | 'PRO' | 'ENTERPRISE', CanonicalPlan> = {
  FREE: {
    id: 'plan_free',
    code: 'FREE',
    name: 'Free Plan',
    monthlyPriceCents: 0,
    yearlyPriceCents: 0,
    features: {
      maxLinks: 5,
      customDomains: false,
      removeBranding: false,
      customThemes: false,
      analyticsRetentionDays: 7,
      directMonetizationFeePercent: 10,
      scheduledLinks: false,
      passwordProtection: false,
      ageRestriction: false,
      analyticsExport: false,
      webhooks: false,
      teamSeats: 1,
      desktopBento: false,
      maxRoutingRules: 0,
      hubLandings: false,
      linkHealthMonitor: false,
      heatmap90d: false,
    },
  },
  PRO: {
    id: 'plan_pro',
    code: 'PRO',
    name: 'Creator Pro',
    monthlyPriceCents: 200,
    yearlyPriceCents: 2000,
    features: {
      maxLinks: 9999,
      customDomains: false,
      removeBranding: true,
      customThemes: true,
      analyticsRetentionDays: 90,
      directMonetizationFeePercent: 0,
      scheduledLinks: true,
      passwordProtection: false,
      ageRestriction: false,
      analyticsExport: false,
      webhooks: false,
      teamSeats: 1,
      desktopBento: true,
      maxRoutingRules: 2,
      hubLandings: false,
      linkHealthMonitor: false,
      heatmap90d: true,
    },
  },
  ENTERPRISE: {
    id: 'plan_ent',
    code: 'ENTERPRISE',
    name: 'Enterprise Studio',
    monthlyPriceCents: 500,
    yearlyPriceCents: 5000,
    features: {
      maxLinks: 9999,
      customDomains: true,
      removeBranding: true,
      customThemes: true,
      analyticsRetentionDays: 365,
      directMonetizationFeePercent: 0,
      scheduledLinks: true,
      passwordProtection: true,
      ageRestriction: true,
      analyticsExport: true,
      webhooks: true,
      teamSeats: 5,
      desktopBento: true,
      maxRoutingRules: 12,
      hubLandings: true,
      linkHealthMonitor: true,
      heatmap90d: true,
    },
  },
};

// ============================================================================
// Canonical Theme Presets
// ============================================================================

export interface CanonicalThemePreset {
  id: string;
  name: string;
  bgType: 'SOLID' | 'GRADIENT' | 'IMAGE';
  bgValue: string;
  bgPattern?: BgPattern;
  cardStyle?: CardSurfaceStyle;
  accentColor?: string;
  particleEffect?: ParticleEffect;
  titleEffect?: TitleEffect;
  heroStyle?: HeroStyle;
  heroBannerUrl?: string | null;
  socialStyle?: SocialChipsStyle;
  scrollAutoActivate?: boolean;
  stickyMobileBar?: boolean;
  layoutMode?: ProfileLayoutMode;
  btnStyle: 'FILLED' | 'OUTLINE' | 'SHADOW' | 'ROUNDED' | 'GLASS';
  btnColor: string;
  btnTextColor: string;
  textColor: string;
  btnRadius: number;
  fontFamily: string;
  isDefault?: boolean;
  isPro?: boolean;
}

export const CANONICAL_THEME_PRESETS: CanonicalThemePreset[] = [
  {
    id: 'obsidian-carbon',
    name: 'Obsidian Carbon',
    bgType: 'SOLID',
    bgValue: '#09090b',
    btnStyle: 'FILLED',
    btnColor: '#18181b',
    btnTextColor: '#fafafa',
    textColor: '#fafafa',
    btnRadius: 9999,
    fontFamily: 'Geist',
    isDefault: true,
  },
  {
    id: 'minimalist-paper',
    name: 'Alpine Snow',
    bgType: 'SOLID',
    bgValue: '#f8fafc',
    btnStyle: 'FILLED',
    btnColor: '#ffffff',
    btnTextColor: '#0f172a',
    textColor: '#0f172a',
    btnRadius: 12,
    fontFamily: 'Inter',
  },
  {
    id: 'sunset-aurora',
    name: 'Sunset Aurora',
    bgType: 'GRADIENT',
    bgValue: 'linear-gradient(135deg, #180d24 0%, #2e0854 50%, #4a154b 100%)',
    btnStyle: 'FILLED',
    btnColor: '#ffffff',
    btnTextColor: '#1a0933',
    textColor: '#ffffff',
    btnRadius: 9999,
    fontFamily: 'Inter',
  },
  {
    id: 'emerald-forest',
    name: 'Forest Emerald',
    bgType: 'GRADIENT',
    bgValue: 'linear-gradient(135deg, #022018 0%, #064e3b 100%)',
    btnStyle: 'FILLED',
    btnColor: '#ffffff',
    btnTextColor: '#064e3b',
    textColor: '#ecfdf5',
    btnRadius: 12,
    fontFamily: 'Inter',
  },
  {
    id: 'midnight-ocean',
    name: 'Midnight Ocean',
    bgType: 'GRADIENT',
    bgValue: 'linear-gradient(135deg, #090d16 0%, #0f172a 100%)',
    btnStyle: 'FILLED',
    btnColor: '#1e293b',
    btnTextColor: '#38bdf8',
    textColor: '#f8fafc',
    btnRadius: 12,
    fontFamily: 'Inter',
  },
  {
    id: 'cyberpunk-neon',
    name: 'Cyberpunk Neon',
    bgType: 'GRADIENT',
    bgValue: 'linear-gradient(135deg, #09090b 0%, #020617 100%)',
    btnStyle: 'OUTLINE',
    btnColor: '#06b6d4',
    btnTextColor: '#22d3ee',
    textColor: '#f8fafc',
    btnRadius: 8,
    fontFamily: 'Space Grotesk',
  },
  {
    id: 'bento-linen',
    name: 'Bento Linen',
    bgType: 'SOLID',
    bgValue: '#faf8f5',
    btnStyle: 'FILLED',
    btnColor: '#1c1917',
    btnTextColor: '#faf8f5',
    textColor: '#1c1917',
    btnRadius: 16,
    fontFamily: 'Inter',
  },
  {
    id: 'solar-gold',
    name: 'Solar Gold',
    bgType: 'SOLID',
    bgValue: '#0c0a09',
    btnStyle: 'FILLED',
    btnColor: '#eab308',
    btnTextColor: '#000000',
    textColor: '#fef08a',
    btnRadius: 9999,
    fontFamily: 'Space Grotesk',
  },
  {
    id: 'neo-brutalist-pop',
    name: 'Neo-Brutalist Pop',
    bgType: 'SOLID',
    bgValue: '#fef08a',
    btnStyle: 'SHADOW',
    btnColor: '#ffffff',
    btnTextColor: '#09090b',
    textColor: '#09090b',
    btnRadius: 10,
    fontFamily: 'Space Grotesk',
  },
  {
    id: 'tokyo-sakura',
    name: 'Tokyo Sakura',
    bgType: 'GRADIENT',
    bgValue: 'linear-gradient(135deg, #1f121d 0%, #3b122c 50%, #18181b 100%)',
    btnStyle: 'FILLED',
    btnColor: '#fbcfe8',
    btnTextColor: '#3b0724',
    textColor: '#fdf2f8',
    btnRadius: 9999,
    fontFamily: 'Outfit',
  },
  {
    id: 'glassmorphic-frosted',
    name: 'Glassmorphic Frosted',
    bgType: 'GRADIENT',
    bgValue: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #311042 100%)',
    btnStyle: 'GLASS',
    btnColor: 'rgba(255, 255, 255, 0.14)',
    btnTextColor: '#ffffff',
    textColor: '#f8fafc',
    btnRadius: 16,
    fontFamily: 'Plus Jakarta Sans',
  },
  {
    id: 'nordic-matcha',
    name: 'Nordic Matcha',
    bgType: 'SOLID',
    bgValue: '#f2f5ef',
    btnStyle: 'FILLED',
    btnColor: '#2d4030',
    btnTextColor: '#f2f5ef',
    textColor: '#1c2a1e',
    btnRadius: 14,
    fontFamily: 'DM Sans',
  },
  {
    id: 'crimson-velvet',
    name: 'Crimson Velvet',
    bgType: 'GRADIENT',
    bgValue: 'linear-gradient(135deg, #180609 0%, #3f0d16 60%, #1f080d 100%)',
    btnStyle: 'OUTLINE',
    btnColor: '#fda4af',
    btnTextColor: '#ffe4e6',
    textColor: '#fff1f2',
    btnRadius: 12,
    fontFamily: 'Playfair Display',
  },
  {
    id: 'monochrome-editorial',
    name: 'Monochrome Editorial',
    bgType: 'SOLID',
    bgValue: '#ffffff',
    btnStyle: 'SHADOW',
    btnColor: '#f8fafc',
    btnTextColor: '#09090b',
    textColor: '#09090b',
    btnRadius: 0,
    fontFamily: 'Playfair Display',
  },
  {
    id: 'synthwave-dusk',
    name: 'Synthwave Dusk',
    bgType: 'GRADIENT',
    bgValue: 'linear-gradient(135deg, #090418 0%, #240b36 55%, #4c1d95 100%)',
    btnStyle: 'GLASS',
    btnColor: 'rgba(244, 114, 182, 0.18)',
    btnTextColor: '#fdf4ff',
    textColor: '#fae8ff',
    btnRadius: 12,
    fontFamily: 'Fira Code',
  },
  {
    id: 'carbon-copper',
    name: 'Carbon Copper',
    bgType: 'SOLID',
    bgValue: '#12100e',
    btnStyle: 'FILLED',
    btnColor: '#d97706',
    btnTextColor: '#09090b',
    textColor: '#fef3c7',
    btnRadius: 8,
    fontFamily: 'Outfit',
  },
  {
    id: 'aurora-obsidian',
    name: 'Aurora Obsidian',
    bgType: 'SOLID',
    bgValue: '#09090b',
    bgPattern: 'AURORA',
    cardStyle: 'GLASS',
    accentColor: '#10b981',
    btnStyle: 'GLASS',
    btnColor: '#10b981',
    btnTextColor: '#ffffff',
    textColor: '#fafafa',
    btnRadius: 14,
    fontFamily: 'Geist',
    isPro: true,
  },
  {
    id: 'blueprint-grid',
    name: 'Blueprint Grid',
    bgType: 'SOLID',
    bgValue: '#070a12',
    bgPattern: 'GRID',
    cardStyle: 'BORDERED',
    accentColor: '#38bdf8',
    btnStyle: 'OUTLINE',
    btnColor: '#38bdf8',
    btnTextColor: '#e0f2fe',
    textColor: '#f8fafc',
    btnRadius: 8,
    fontFamily: 'Space Grotesk',
    isPro: true,
  },
  {
    id: 'topo-emerald',
    name: 'Topo Emerald',
    bgType: 'SOLID',
    bgValue: '#03130f',
    bgPattern: 'CONTOUR',
    cardStyle: 'BORDERED',
    accentColor: '#10b981',
    btnStyle: 'FILLED',
    btnColor: '#10b981',
    btnTextColor: '#052e16',
    textColor: '#ecfdf5',
    btnRadius: 12,
    fontFamily: 'JetBrains Mono',
    isPro: true,
  },
  {
    id: 'dot-matrix-snow',
    name: 'Dot Matrix Snow',
    bgType: 'SOLID',
    bgValue: '#f8fafc',
    bgPattern: 'DOTS',
    cardStyle: 'NEO_BRUTALIST',
    accentColor: '#0f172a',
    btnStyle: 'SHADOW',
    btnColor: '#ffffff',
    btnTextColor: '#09090b',
    textColor: '#0f172a',
    btnRadius: 10,
    fontFamily: 'Outfit',
    isPro: true,
  },
  {
    id: 'kinetic-monochrome',
    name: 'Kinetic Monochrome',
    bgType: 'SOLID',
    bgValue: '#09090b',
    bgPattern: 'CONTOUR',
    cardStyle: 'KINETIC_SLASH',
    accentColor: '#fafafa',
    particleEffect: 'STARFIELD',
    titleEffect: 'TYPEWRITER',
    heroStyle: 'FULL_BLEED',
    socialStyle: 'KINETIC_WAVE',
    scrollAutoActivate: true,
    stickyMobileBar: true,
    layoutMode: 'LIST',
    btnStyle: 'FILLED',
    btnColor: '#121215',
    btnTextColor: '#fafafa',
    textColor: '#fafafa',
    btnRadius: 4,
    fontFamily: 'Cinzel',
    isPro: true,
  },
  {
    id: 'kinetic-ember',
    name: 'Kinetic Ember',
    bgType: 'SOLID',
    bgValue: '#09090b',
    bgPattern: 'MINIMAL',
    cardStyle: 'KINETIC_SLASH',
    accentColor: '#e8763a',
    particleEffect: 'EMBERS',
    titleEffect: 'TYPEWRITER',
    heroStyle: 'FULL_BLEED',
    socialStyle: 'KINETIC_WAVE',
    scrollAutoActivate: true,
    stickyMobileBar: true,
    layoutMode: 'LIST',
    btnStyle: 'FILLED',
    btnColor: '#18181b',
    btnTextColor: '#fafafa',
    textColor: '#fafafa',
    btnRadius: 4,
    fontFamily: 'Cinzel',
    isPro: true,
  },
  {
    id: 'kinetic-emerald',
    name: 'Kinetic Emerald',
    bgType: 'SOLID',
    bgValue: '#070a09',
    bgPattern: 'GRID',
    cardStyle: 'KINETIC_SLASH',
    accentColor: '#10b981',
    particleEffect: 'MATRIX',
    titleEffect: 'GLOW',
    heroStyle: 'FULL_BLEED',
    socialStyle: 'KINETIC_WAVE',
    scrollAutoActivate: true,
    stickyMobileBar: true,
    layoutMode: 'LIST',
    btnStyle: 'FILLED',
    btnColor: '#111614',
    btnTextColor: '#ecfdf5',
    textColor: '#ecfdf5',
    btnRadius: 4,
    fontFamily: 'Space Grotesk',
    isPro: true,
  },
  {
    id: 'kinetic-violet',
    name: 'Kinetic Violet',
    bgType: 'SOLID',
    bgValue: '#090714',
    bgPattern: 'AURORA',
    cardStyle: 'KINETIC_SLASH',
    accentColor: '#8b5cf6',
    particleEffect: 'STARFIELD',
    titleEffect: 'SHIMMER',
    heroStyle: 'FULL_BLEED',
    socialStyle: 'KINETIC_STATIC',
    scrollAutoActivate: true,
    stickyMobileBar: true,
    btnStyle: 'FILLED',
    btnColor: '#161129',
    btnTextColor: '#f5f3ff',
    textColor: '#f5f3ff',
    btnRadius: 4,
    fontFamily: 'Outfit',
    isPro: true,
  },
];

