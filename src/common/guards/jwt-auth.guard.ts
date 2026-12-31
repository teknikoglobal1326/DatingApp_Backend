import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { AuthAudience } from '../constants/error-codes';
import { AUDIENCE_KEY } from '../decorators/auth.decorators';
import { AuthenticatedUser } from '../decorators/current-user.decorator';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context
      .switchToHttp()
      .getRequest<Request & { user?: AuthenticatedUser }>();

    const token = this.extractToken(request);
    if (!token) {
      throw new UnauthorizedException('Missing authentication token');
    }

    const requiredAudiences =
      this.reflector.getAllAndOverride<AuthAudience[]>(AUDIENCE_KEY, [
        context.getHandler(),
        context.getClass(),
      ]) ?? ['customer', 'host', 'agency', 'admin'];

    for (const aud of requiredAudiences) {
      const secret = this.getSecretForAudience(aud);
      try {
        const payload = await this.jwtService.verifyAsync<AuthenticatedUser>(
          token,
          { secret },
        );
        if (payload.audience === aud) {
          request.user = payload;
          return true;
        }
      } catch {
        // Try next allowed audience
      }
    }

    throw new UnauthorizedException('Invalid or expired token for this audience');
  }

  private extractToken(req: Request): string | null {
    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith('Bearer ')) {
      return authHeader.slice(7);
    }
    const cookies = req.cookies as Record<string, string> | undefined;
    if (cookies?.access_token) {
      return cookies.access_token;
    }
    return null;
  }

  private getSecretForAudience(audience: AuthAudience): string {
    if (audience === 'admin') {
      return this.configService.get<string>('jwt.adminSecret', '');
    }
    if (audience === 'agency') {
      return this.configService.get<string>('jwt.agencySecret', '');
    }
    return this.configService.get<string>('jwt.appSecret', '');
  }
}
