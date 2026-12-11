import type { Request, Response } from 'express';
import { AuthController } from './auth.controller';
import type { AuthService } from './auth.service';
import type { ConfigService } from '@nestjs/config';

function createMockResponse() {
  const res = {
    cookie: jest.fn().mockReturnThis(),
    clearCookie: jest.fn().mockReturnThis(),
    redirect: jest.fn().mockReturnThis(),
  };
  return res as unknown as Response & {
    cookie: jest.Mock;
    clearCookie: jest.Mock;
    redirect: jest.Mock;
  };
}

function createMockRequest(opts: {
  headers?: Record<string, string>;
  secure?: boolean;
}): Request {
  return {
    headers: opts.headers ?? {},
    secure: Boolean(opts.secure),
  } as unknown as Request;
}

describe('AuthController (Google OAuth State & Cross-Origin Bounce)', () => {
  let controller: AuthController;
  let authService: {
    generateOAuthState: jest.Mock;
    getGoogleAuthUrl: jest.Mock;
    handleGoogleCallback: jest.Mock;
    createOneTimeExchangeCode: jest.Mock;
    exchangeOneTimeCode: jest.Mock;
  };
  let envMap: Record<string, string | undefined>;

  beforeEach(() => {
    envMap = {
      GOOGLE_CLIENT_ID: 'gcp-client-id.apps.googleusercontent.com',
      GOOGLE_CLIENT_SECRET: 'gcp-client-secret',
      GOOGLE_CALLBACK_URL: 'https://onelink-api.onrender.com/api/auth/google/callback',
      FRONTEND_URL: 'https://onelink-saas.vercel.app',
    };

    authService = {
      generateOAuthState: jest.fn().mockReturnValue('a'.repeat(48)),
      getGoogleAuthUrl: jest.fn(async (state?: string) =>
        `https://accounts.google.com/o/oauth2/v2/auth?client_id=gcp&state=${state ?? ''}`,
      ),
      handleGoogleCallback: jest.fn().mockResolvedValue({ accessToken: 'jwt-token-123' }),
      createOneTimeExchangeCode: jest.fn().mockResolvedValue('b'.repeat(48)),
      exchangeOneTimeCode: jest.fn().mockResolvedValue({ accessToken: 'jwt-token-123' }),
    };

    const configService = {
      get: jest.fn((key: string) => envMap[key]),
    } as unknown as ConfigService;

    controller = new AuthController(authService as unknown as AuthService, configService);
  });

  it('bounces cross-host Vercel proxy /api/auth/google requests directly to Render origin without setting a cookie', async () => {
    const req = createMockRequest({
      headers: {
        'x-forwarded-host': 'onelink-saas.vercel.app',
        'x-forwarded-proto': 'https',
        host: 'onelink-api.onrender.com',
      },
    });
    const res = createMockResponse();

    await controller.googleAuth(undefined, req, res);

    expect(res.cookie).not.toHaveBeenCalled();
    expect(authService.getGoogleAuthUrl).not.toHaveBeenCalled();
    expect(res.redirect).toHaveBeenCalledWith(
      'https://onelink-api.onrender.com/api/auth/google?direct=1',
    );
  });

  it('sets onelink_oauth_state on path "/" with secure=true when direct=1 or hostnames match', async () => {
    const req = createMockRequest({
      headers: {
        host: 'onelink-api.onrender.com',
        'x-forwarded-proto': 'https',
      },
    });
    const res = createMockResponse();

    await controller.googleAuth('1', req, res);

    expect(res.cookie).toHaveBeenCalledWith(
      'onelink_oauth_state',
      'a'.repeat(48),
      expect.objectContaining({
        httpOnly: true,
        sameSite: 'lax',
        secure: true,
        path: '/',
      }),
    );
    expect(res.redirect).toHaveBeenCalledWith(
      `https://accounts.google.com/o/oauth2/v2/auth?client_id=gcp&state=${'a'.repeat(48)}`,
    );
  });

  it('does not bounce localhost:3000 -> localhost:3001 (same hostname) and uses secure=false on HTTP', async () => {
    envMap.GOOGLE_CALLBACK_URL = 'http://localhost:3001/api/auth/google/callback';
    envMap.FRONTEND_URL = 'http://localhost:3000';

    const req = createMockRequest({
      headers: {
        'x-forwarded-host': 'localhost:3000',
        'x-forwarded-proto': 'http',
        host: '127.0.0.1:3001',
      },
      secure: false,
    });
    const res = createMockResponse();

    await controller.googleAuth(undefined, req, res);

    expect(res.cookie).toHaveBeenCalledWith(
      'onelink_oauth_state',
      'a'.repeat(48),
      expect.objectContaining({
        httpOnly: true,
        sameSite: 'lax',
        secure: false,
        path: '/',
      }),
    );
    expect(res.redirect).toHaveBeenCalledWith(
      expect.stringContaining('https://accounts.google.com/o/oauth2/v2/auth'),
    );
  });

  it('validates matching OAuth state cookie in googleCallback, clears both cookie paths, and redirects with exchange code', async () => {
    const state = 'a'.repeat(48);
    const req = createMockRequest({
      headers: {
        host: 'onelink-api.onrender.com',
        'x-forwarded-proto': 'https',
        cookie: `onelink_oauth_state=${state}`,
      },
    });
    const res = createMockResponse();

    await controller.googleCallback('google-auth-code', state, undefined, req, res);

    expect(res.clearCookie).toHaveBeenCalledWith(
      'onelink_oauth_state',
      expect.objectContaining({ path: '/', secure: true }),
    );
    expect(res.clearCookie).toHaveBeenCalledWith(
      'onelink_oauth_state',
      expect.objectContaining({ path: '/api/auth/google/callback', secure: true }),
    );
    expect(authService.handleGoogleCallback).toHaveBeenCalledWith('google-auth-code', state);
    expect(authService.createOneTimeExchangeCode).toHaveBeenCalledWith('jwt-token-123');
    expect(res.redirect).toHaveBeenCalledWith(
      `https://onelink-saas.vercel.app/auth/callback?code=${'b'.repeat(48)}`,
    );
  });

  it('rejects missing or mismatched OAuth state cookie with Invalid OAuth security state parameter', async () => {
    const reqMissingCookie = createMockRequest({
      headers: {
        host: 'onelink-api.onrender.com',
        'x-forwarded-proto': 'https',
      },
    });
    const res1 = createMockResponse();

    await controller.googleCallback('google-auth-code', 'a'.repeat(48), undefined, reqMissingCookie, res1);

    expect(authService.handleGoogleCallback).not.toHaveBeenCalled();
    expect(res1.redirect).toHaveBeenCalledWith(
      `https://onelink-saas.vercel.app/login?error=${encodeURIComponent('Invalid OAuth security state parameter')}`,
    );

    const reqMismatch = createMockRequest({
      headers: {
        host: 'onelink-api.onrender.com',
        'x-forwarded-proto': 'https',
        cookie: `onelink_oauth_state=${'c'.repeat(48)}`,
      },
    });
    const res2 = createMockResponse();

    await controller.googleCallback('google-auth-code', 'a'.repeat(48), undefined, reqMismatch, res2);

    expect(authService.handleGoogleCallback).not.toHaveBeenCalled();
    expect(res2.redirect).toHaveBeenCalledWith(
      `https://onelink-saas.vercel.app/login?error=${encodeURIComponent('Invalid OAuth security state parameter')}`,
    );
  });
});
