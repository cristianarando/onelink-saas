import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
  Optional,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { RedisService } from '../../../infrastructure/cache/redis.service';
import { PrismaService } from '../../../infrastructure/database/prisma.service';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly redis: RedisService,
    @Optional() private readonly prisma?: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const authHeader = request.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('Authentication token missing or malformed');
    }

    const token = authHeader.split(' ')[1];
    try {
      const payload = await this.jwtService.verifyAsync(token);

      // Verify ban status via Redis, falling back to PostgreSQL if Redis is degraded/unavailable
      let isBanned = false;
      const redisClient = typeof this.redis?.getClient === 'function' ? this.redis.getClient() : {};
      if (redisClient) {
        try {
          isBanned = await this.redis.sismember('auth:banned_users', payload.sub);
        } catch {
          if (this.prisma?.user?.findUnique) {
            const dbUser = await this.prisma.user.findUnique({
              where: { id: payload.sub },
              select: { isBanned: true },
            });
            isBanned = Boolean(dbUser?.isBanned);
          }
        }
      } else if (this.prisma?.user?.findUnique) {
        const dbUser = await this.prisma.user.findUnique({
          where: { id: payload.sub },
          select: { isBanned: true },
        });
        isBanned = Boolean(dbUser?.isBanned);
      }

      if (isBanned) {
        throw new UnauthorizedException('Your account has been suspended by trust & safety.');
      }

      (request as any).user = {
        id: payload.sub,
        email: payload.email,
        role: payload.role,
      };
      return true;
    } catch (err: unknown) {
      if (err instanceof UnauthorizedException) {
        throw err;
      }
      throw new UnauthorizedException('Invalid or expired authentication token');
    }
  }
}
