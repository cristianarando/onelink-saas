import { Controller, Post, Get, Body, HttpCode, HttpStatus, UsePipes, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { Role } from '@repo/prisma';
import { EvaluateUrlSchema } from '@repo/shared';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { RateLimitGuard, RateLimit } from '../../common/guards/rate-limit.guard';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { SentinelAiService } from './sentinel-ai.service';
import { SentinelEvaluationResult } from './sentinel-ai.types';

export class EvaluateUrlDto {
  url!: string;
}

@ApiTags('Sentinel AI Security')
@Controller('sentinel')
export class SentinelAiController {
  constructor(private readonly sentinelAi: SentinelAiService) {}

  @Post('evaluate')
  @UseGuards(JwtAuthGuard, RateLimitGuard)
  @ApiBearerAuth()
  @RateLimit(20, 60)
  @UsePipes(new ZodValidationPipe(EvaluateUrlSchema))
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Evaluate URL with Sentinel AI',
    description: 'In-process sub-18ms threat evaluation using Shannon entropy and homoglyph detection without external tokens.',
  })
  @ApiResponse({ status: 200, description: 'Evaluation completed successfully' })
  async evaluateUrl(@Body() dto: EvaluateUrlDto): Promise<SentinelEvaluationResult> {
    return await this.sentinelAi.evaluateUrl(dto.url);
  }

  @Get('telemetry')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.OWNER, Role.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get Sentinel AI Engine Telemetry' })
  async getTelemetry() {
    return await this.sentinelAi.getTelemetry();
  }
}
