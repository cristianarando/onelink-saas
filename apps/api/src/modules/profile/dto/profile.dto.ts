import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { SocialPlatform, BgType, BtnStyle } from '@repo/prisma';

export class UpdateProfileDto {
  @ApiPropertyOptional({ example: 'alexrivera', description: 'Vanity username handle' })
  username?: string;

  @ApiPropertyOptional({ example: 'Alex Rivera ⚡', description: 'Display title of profile' })
  title?: string | null;

  @ApiPropertyOptional({ example: 'Tech & Lifestyle creator', description: 'Creator biography' })
  bio?: string | null;

  @ApiPropertyOptional({ example: 'https://images.unsplash.com/...', description: 'Avatar image URL' })
  avatarUrl?: string | null;

  @ApiPropertyOptional({ example: '11111111-1111-1111-1111-111111111111', description: 'Theme preset UUID' })
  themeId?: string | null;

  @ApiPropertyOptional({ example: true, description: 'Whether profile is publicly visible' })
  isPublished?: boolean;

  @ApiPropertyOptional({ example: 'Alex Rivera Links', description: 'Custom page title for SEO' })
  seoTitle?: string | null;

  @ApiPropertyOptional({ example: 'Find all my latest content, videos and tools.', description: 'Meta description' })
  seoDesc?: string | null;
  searchIndexing?: boolean;
  vcardEnabled?: boolean;
}

import type {
  BgPattern,
  CardSurfaceStyle,
  HeroArtworkId,
  HeroStyle,
  ParticleEffect,
  ProfileLayoutMode,
  ProWidgetsConfig,
  SocialChipsStyle,
  TitleEffect,
} from '@repo/shared';

export class UpdateCustomThemeDto {
  @ApiProperty({ enum: BgType, default: BgType.SOLID })
  bgType!: BgType;

  @ApiProperty({ example: '#09090b', description: 'Hex color or linear-gradient string' })
  bgValue!: string;

  @ApiPropertyOptional({ example: 'MINIMAL', default: 'MINIMAL' })
  bgPattern?: BgPattern;

  @ApiPropertyOptional({ example: 62, default: 62 })
  bgScrimOpacity?: number;

  @ApiPropertyOptional({ example: 0, default: 0 })
  bgBlur?: number;

  @ApiPropertyOptional({ example: 'DEFAULT', default: 'DEFAULT' })
  cardStyle?: CardSurfaceStyle;

  @ApiPropertyOptional({ example: 'onelink-architecture', nullable: true })
  heroArtwork?: HeroArtworkId | null;

  @ApiPropertyOptional({ example: '#10b981', nullable: true })
  accentColor?: string | null;

  @ApiPropertyOptional({ example: 'NONE', default: 'NONE' })
  particleEffect?: ParticleEffect;

  @ApiPropertyOptional({ example: 'STATIC', default: 'STATIC' })
  titleEffect?: TitleEffect;

  @ApiPropertyOptional({ example: 'COMPACT', default: 'COMPACT' })
  heroStyle?: HeroStyle;

  @ApiPropertyOptional({ example: 'https://images.unsplash.com/...', nullable: true })
  heroBannerUrl?: string | null;

  @ApiPropertyOptional({ example: 'DEFAULT', default: 'DEFAULT' })
  socialStyle?: SocialChipsStyle;

  @ApiPropertyOptional({ example: false, default: false })
  scrollAutoActivate?: boolean;

  @ApiPropertyOptional({ example: false, default: false })
  stickyMobileBar?: boolean;

  @ApiPropertyOptional({ example: 'CLASSIC', default: 'CLASSIC' })
  layoutMode?: ProfileLayoutMode;

  @ApiPropertyOptional({ example: false, default: false })
  enablePublicFilters?: boolean;

  @ApiPropertyOptional({ nullable: true })
  proWidgets?: ProWidgetsConfig | null;

  @ApiProperty({ enum: BtnStyle, default: BtnStyle.FILLED })
  btnStyle!: BtnStyle;

  @ApiProperty({ example: '#27272a', description: 'Button surface color' })
  btnColor!: string;

  @ApiProperty({ example: '#ffffff', description: 'Button text color' })
  btnTextColor!: string;

  @ApiProperty({ example: 'Inter', default: 'Inter' })
  fontFamily!: string;

  @ApiProperty({ example: '#ffffff', default: '#000000' })
  textColor!: string;

  @ApiProperty({ example: 8, default: 8, description: 'Border radius in px' })
  btnRadius!: number;
}

export class CreateSocialLinkDto {
  @ApiProperty({ enum: SocialPlatform })
  platform!: SocialPlatform;

  @ApiProperty({ example: 'https://youtube.com/@alexrivera', description: 'Social platform link or handle' })
  url!: string;

  @ApiPropertyOptional({ example: 0 })
  position?: number;

  @ApiPropertyOptional({ default: true })
  isActive?: boolean;
}

export class UpdateSocialLinkDto {
  @ApiPropertyOptional({ enum: SocialPlatform })
  platform?: SocialPlatform;

  @ApiPropertyOptional({ example: 'https://youtube.com/@alexrivera' })
  url?: string;

  @ApiPropertyOptional()
  position?: number;

  @ApiPropertyOptional()
  isActive?: boolean;
}

export class ReorderSocialItemDto {
  @ApiProperty({ example: '55555555-5555-5555-5555-555555555555' })
  id!: string;

  @ApiProperty({ example: 0 })
  position!: number;
}

export class ReorderSocialLinksDto {
  @ApiProperty({ type: [ReorderSocialItemDto] })
  items!: ReorderSocialItemDto[];
}

export class ImportProfileSnapshotDto {
  @ApiPropertyOptional({ enum: ['MERGE', 'REPLACE'], default: 'MERGE' })
  mode!: 'MERGE' | 'REPLACE';

  @ApiPropertyOptional()
  title?: string | null;

  @ApiPropertyOptional()
  bio?: string | null;

  @ApiPropertyOptional()
  seoTitle?: string | null;

  @ApiPropertyOptional()
  seoDesc?: string | null;

  @ApiPropertyOptional()
  searchIndexing?: boolean;

  @ApiPropertyOptional()
  vcardEnabled?: boolean;

  @ApiPropertyOptional({ type: UpdateCustomThemeDto })
  customTheme?: UpdateCustomThemeDto | null;

  @ApiPropertyOptional({ type: [Object] })
  links?: Array<{
    title: string;
    url?: string | null;
    content?: string | null;
    type?: string;
    thumbnailUrl?: string | null;
    badge?: string | null;
    isActive?: boolean;
    isFeatured?: boolean;
    startsAt?: string | null;
    expiresAt?: string | null;
    isAgeRestricted?: boolean;
  }>;

  @ApiPropertyOptional({ type: [Object] })
  socialLinks?: Array<{
    platform: SocialPlatform;
    url: string;
    isActive?: boolean;
  }>;
}
