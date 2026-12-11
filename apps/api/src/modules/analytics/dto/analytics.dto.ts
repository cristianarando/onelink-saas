import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class TrackClickDto {
  @ApiProperty({ description: 'Target link UUID' })
  linkId!: string;

  @ApiProperty({ description: 'Profile UUID' })
  profileId!: string;

  @ApiPropertyOptional({ description: 'HTTP Referrer string' })
  referrer?: string;
}

export class TrackPageViewDto {
  @ApiProperty({ description: 'Profile UUID' })
  profileId!: string;

  @ApiPropertyOptional({ description: 'HTTP Referrer string' })
  referrer?: string;
}

export interface TimeSeriesPoint {
  date: string;
  views: number;
  clicks: number;
}

export interface HeatmapDayPoint {
  date: string;
  views: number;
  clicks: number;
  total: number;
}

export interface HourlyActivityPoint {
  hour: number;
  views: number;
  clicks: number;
  total: number;
}

export interface LinkPerformanceMetric {
  id: string;
  title: string;
  url: string | null;
  clicks: number;
  ctr: number;
}

export interface CategorizedMetric {
  name: string;
  count: number;
  percentage: number;
}

export interface ProfileAnalyticsResponse {
  period: {
    days: number;
    startDate: string;
    endDate: string;
  };
  metrics: {
    totalViews: number;
    viewsGrowth: number;
    totalClicks: number;
    clicksGrowth: number;
    ctr: number;
    ctrGrowth?: number;
    activeLinksCount: number;
  };
  timeSeries: TimeSeriesPoint[];
  heatmap90d: HeatmapDayPoint[];
  hourlyDistribution: HourlyActivityPoint[];
  heatmapUnlocked: boolean;
  topLinks: LinkPerformanceMetric[];
  trafficSources: CategorizedMetric[];
  deviceBreakdown: CategorizedMetric[];
  osBreakdown: CategorizedMetric[];
  countryBreakdown: CategorizedMetric[];
}
