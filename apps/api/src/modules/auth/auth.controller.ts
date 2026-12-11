import {
  Controller,
  Post,
  Get,
  Body,
  Query,
  Res,
  Req,
  UseGuards,
  UsePipes,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import type { Response, Request } from 'express';
import * as crypto from 'crypto';
import { RegisterSchema, LoginSchema, RegisterInput, LoginInput } from '@repo/shared';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { RateLimitGuard, RateLimit } from '../../common/guards/rate-limit.guard';
import { CurrentUser, AuthenticatedUser } from './decorators/current-user.decorator';

export class RegisterDto implements RegisterInput {
  email!: string;
  password!: string;
  username!: string;
  name?: string;
}

export class LoginDto implements LoginInput {
  email!: string;
  password!: string;
}

const OAUTH_STATE_COOKIE = 'onelink_oauth_state';

function parseCookieValue(cookieHeader: string | undefined, name: string): string | undefined {
  if (!cookieHeader) return undefined;
  for (const segment of cookieHeader.split(';')) {
    const idx = segment.indexOf('=');
    if (idx <= 0) continue;
    if (segment.slice(0, idx).trim() === name) {
      return decodeURIComponent(segment.slice(idx + 1).trim());
    }
  }
  return undefined;
}

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService,
  ) {}

  @Get('google')
  @ApiOperation({ summary: 'Initiate Google OAuth 2.0 flow or developer simulation' })
  async googleAuth(@Res() res: Response) {
    const state = this.authService.generateOAuthState();
    res.cookie(OAUTH_STATE_COOKIE, state, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 10 * 60 * 1000,
      path: '/api/auth/google/callback',
    });
    const url = await this.authService.getGoogleAuthUrl(state);
    return res.redirect(url);
  }

  @Get('google/callback')
  @ApiOperation({ summary: 'Handle Google OAuth 2.0 redirect callback' })
  @ApiQuery({ name: 'code', required: false, type: String })
  @ApiQuery({ name: 'state', required: false, type: String })
  @ApiQuery({ name: 'error', required: false, type: String })
  async googleCallback(
    @Query('code') code: string | undefined,
    @Query('state') state: string | undefined,
    @Query('error') error: string | undefined,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    let appUrl =
      this.configService.get<string>('FRONTEND_URL') ||
      this.configService.get<string>('APP_URL') ||
      this.configService.get<string>('NEXT_PUBLIC_APP_URL');

    if (!appUrl) {
      const forwardedHost = (req.headers['x-forwarded-host'] as string) || (req.headers['host'] as string);
      const forwardedProto = (req.headers['x-forwarded-proto'] as string) || 'http';
      if (
        forwardedHost &&
        (forwardedHost === 'localhost' ||
          forwardedHost === '127.0.0.1' ||
          forwardedHost.startsWith('localhost:') ||
          forwardedHost.startsWith('127.0.0.1:') ||
          /^192\.168\.\d+\.\d+(:\d+)?$/.test(forwardedHost))
      ) {
        const cleanHost = forwardedHost.replace(/:3001$/, ':3000');
        appUrl = `${forwardedProto}://${cleanHost}`;
      } else {
        appUrl = 'https://onelink.bio';
      }
    }
    appUrl = appUrl.replace(/\/+$/, '');

    const isRealGoogleConfigured = Boolean(
      this.configService.get<string>('GOOGLE_CLIENT_ID')?.trim() &&
        this.configService.get<string>('GOOGLE_CLIENT_SECRET')?.trim(),
    );
    const cookieState = parseCookieValue(req.headers.cookie, OAUTH_STATE_COOKIE);
    res.clearCookie(OAUTH_STATE_COOKIE, { path: '/api/auth/google/callback' });

    if (error || !code) {
      const errorMsg = encodeURIComponent(error || 'Google authentication was cancelled');
      return res.redirect(`${appUrl}/login?error=${errorMsg}`);
    }

    if (isRealGoogleConfigured) {
      const stateValid =
        typeof state === 'string' &&
        typeof cookieState === 'string' &&
        state.length > 0 &&
        state.length === cookieState.length &&
        crypto.timingSafeEqual(Buffer.from(state), Buffer.from(cookieState));
      if (!stateValid) {
        return res.redirect(
          `${appUrl}/login?error=${encodeURIComponent('Invalid OAuth security state parameter')}`,
        );
      }
    }

    try {
      const result = await this.authService.handleGoogleCallback(code, state);
      const exchangeCode = await this.authService.createOneTimeExchangeCode(result.accessToken);
      return res.redirect(`${appUrl}/auth/callback?code=${encodeURIComponent(exchangeCode)}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to authenticate with Google';
      return res.redirect(`${appUrl}/login?error=${encodeURIComponent(msg)}`);
    }
  }

  @Post('google/exchange')
  @UseGuards(RateLimitGuard)
  @RateLimit(20, 60)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Exchange one-time OAuth authorization code for JWT access token' })
  @ApiResponse({ status: 200, description: 'Returns JWT access token and burns the code' })
  async exchangeGoogleCode(@Body() body: { code?: string }) {
    return await this.authService.exchangeOneTimeCode(body?.code || '');
  }

  @Post('register')
  @UseGuards(RateLimitGuard)
  @RateLimit(15, 60)
  @UsePipes(new ZodValidationPipe(RegisterSchema))
  @ApiOperation({ summary: 'Register a new creator account and reserve username' })
  @ApiResponse({ status: 201, description: 'User registered successfully with initial profile' })
  @ApiResponse({ status: 409, description: 'Email or username already in use' })
  async register(@Body() dto: RegisterDto) {
    return await this.authService.register(dto);
  }

  @Post('login')
  @UseGuards(RateLimitGuard)
  @RateLimit(20, 60)
  @HttpCode(HttpStatus.OK)
  @UsePipes(new ZodValidationPipe(LoginSchema))
  @ApiOperation({ summary: 'Log in with email and password' })
  @ApiResponse({ status: 200, description: 'Authentication successful, returns JWT token' })
  @ApiResponse({ status: 401, description: 'Invalid credentials' })
  @ApiResponse({ status: 403, description: 'Account suspended' })
  async login(@Body() dto: LoginDto) {
    return await this.authService.login(dto);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current authenticated user profile and subscription' })
  @ApiResponse({ status: 200, description: 'Current user session profile' })
  async getMe(@CurrentUser() user: AuthenticatedUser) {
    return await this.authService.getMe(user.id);
  }
}
