import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { LinkType } from '@repo/prisma';
import type { HubConfig, SmartRoutingRule } from '@repo/shared';

export class CreateLinkDto {
  @ApiProperty({ example: 'My YouTube Channel', description: 'Display title of the link' })
  title!: string;

  @ApiPropertyOptional({ example: 'https://youtube.com/@alexrivera', description: 'Destination URL' })
  url?: string | null;

  @ApiPropertyOptional({ example: 'Free developer guide and tips', description: 'Body text or note content' })
  content?: string | null;

  @ApiPropertyOptional({ enum: LinkType, default: LinkType.LINK })
  type?: LinkType;

  @ApiPropertyOptional({ example: 'https://cdn.onelink.bio/icons/yt.png' })
  thumbnailUrl?: string | null;

  @ApiPropertyOptional({ default: true })
  isActive?: boolean;

  @ApiPropertyOptional({ description: 'Scheduled appearance date ISO string' })
  startsAt?: string | null;

  @ApiPropertyOptional({ description: 'Scheduled expiration date ISO string' })
  expiresAt?: string | null;

  @ApiPropertyOptional({ default: false })
  isPasswordProtected?: boolean;

  @ApiPropertyOptional({ description: 'Access PIN or password for gated content' })
  password?: string | null;

  @ApiPropertyOptional({ default: false })
  isAgeRestricted?: boolean;

  @ApiPropertyOptional({ example: 'NEW', description: 'Badge pill text' })
  badge?: string | null;

  @ApiPropertyOptional({ default: false, description: 'Highlight link with Spotlight card treatment' })
  isFeatured?: boolean;

  @ApiPropertyOptional({ example: 'Projects', description: 'Optional grouping category' })
  category?: string | null;

  @ApiPropertyOptional({ example: ['opensource', 'nextjs'], description: 'Filter tags' })
  tags?: string[];

  @ApiPropertyOptional({ example: 1, description: 'Bento grid column span (1 or 2)' })
  colSpan?: number;

  @ApiPropertyOptional({ description: 'Conditional smart routing rules' })
  routingRules?: SmartRoutingRule[] | null;

  @ApiPropertyOptional({ example: 'inside-link-hub', description: 'HUB micro-landing URL slug' })
  hubSlug?: string | null;

  @ApiPropertyOptional({ description: 'HUB micro-landing configuration payload' })
  hubConfig?: HubConfig | null;
}

export class UpdateLinkDto {
  @ApiPropertyOptional()
  title?: string;

  @ApiPropertyOptional()
  url?: string | null;

  @ApiPropertyOptional()
  content?: string | null;

  @ApiPropertyOptional({ enum: LinkType })
  type?: LinkType;

  @ApiPropertyOptional()
  thumbnailUrl?: string | null;

  @ApiPropertyOptional()
  isActive?: boolean;

  @ApiPropertyOptional({ description: 'Scheduled appearance date ISO string' })
  startsAt?: string | null;

  @ApiPropertyOptional({ description: 'Scheduled expiration date ISO string' })
  expiresAt?: string | null;

  @ApiPropertyOptional()
  isPasswordProtected?: boolean;

  @ApiPropertyOptional()
  password?: string | null;

  @ApiPropertyOptional()
  isAgeRestricted?: boolean;

  @ApiPropertyOptional({ example: 'NEW', description: 'Badge pill text' })
  badge?: string | null;

  @ApiPropertyOptional({ description: 'Highlight link with Spotlight card treatment' })
  isFeatured?: boolean;

  @ApiPropertyOptional()
  category?: string | null;

  @ApiPropertyOptional()
  tags?: string[];

  @ApiPropertyOptional()
  colSpan?: number;

  @ApiPropertyOptional()
  routingRules?: SmartRoutingRule[] | null;

  @ApiPropertyOptional()
  hubSlug?: string | null;

  @ApiPropertyOptional()
  hubConfig?: HubConfig | null;
}

export class ReorderItemDto {
  @ApiProperty({ example: '11111111-1111-1111-1111-111111111111' })
  id!: string;

  @ApiProperty({ example: 0 })
  position!: number;
}

export class ReorderLinksDto {
  @ApiProperty({ type: [ReorderItemDto] })
  items!: ReorderItemDto[];
}

export class ExtractUrlMetadataDto {
  @ApiProperty({ example: 'https://github.com/cristianarando/onelink-saas' })
  url!: string;
}

export class BulkLinkActionDto {
  @ApiProperty({ type: [String] })
  linkIds!: string[];

  @ApiProperty({ enum: ['ACTIVATE', 'PAUSE', 'DELETE'] })
  action!: 'ACTIVATE' | 'PAUSE' | 'DELETE';
}

export class HealthCheckLinksDto {
  @ApiPropertyOptional({ type: [String] })
  linkIds?: string[];
}
