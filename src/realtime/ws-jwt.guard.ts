import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { WsException } from '@nestjs/websockets';
import { Socket } from 'socket.io';
import { AuthAudience } from '../common/constants/error-codes';
import { AuthenticatedUser } from '../common/decorators/current-user.decorator';

@Injectable()
export class WsJwtGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const client = context.switchToWs().getClient<Socket>();
    if (client.data?.user) {
      return true;
    }

    const user = await this.verifySocket(client);
    if (!user) {
      throw new WsException('Unauthorized socket connection');
    }
    client.data.user = user;
    return true;
  }

  async verifySocket(client: Socket): Promise<AuthenticatedUser | null> {
    const authToken = client.handshake.auth?.token as string | undefined;
    const headerAuth = client.handshake.headers?.authorization;
    const token =
      authToken ||
      (headerAuth?.startsWith('Bearer ') ? headerAuth.slice(7) : undefined);

    if (!token) return null;

    const audiences: AuthAudience[] = ['customer', 'host', 'agency', 'admin'];
    for (const aud of audiences) {
      const secret =
        aud === 'admin'
          ? this.configService.get<string>('jwt.adminSecret', '')
          : aud === 'agency'
            ? this.configService.get<string>('jwt.agencySecret', '')
            : this.configService.get<string>('jwt.appSecret', '');
      try {
        const payload = await this.jwtService.verifyAsync<AuthenticatedUser>(
          token,
          { secret },
        );
        if (payload.audience === aud) {
          return payload;
        }
      } catch {
        // try next audience
      }
    }
    return null;
  }
}
