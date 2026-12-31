import { Inject, UseGuards } from '@nestjs/common';
import {
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import Redis from 'ioredis';
import { Server, Socket } from 'socket.io';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { REDIS_CLIENT } from '../../infrastructure/redis/redis.module';
import { WsJwtGuard } from '../ws-jwt.guard';

@WebSocketGateway({ namespace: '/presence' })
export class PresenceGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;

  constructor(
    private readonly wsJwtGuard: WsJwtGuard,
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
  ) {}

  async handleConnection(client: Socket) {
    const user = await this.wsJwtGuard.verifySocket(client);
    if (!user) {
      client.disconnect(true);
      return;
    }
    client.data.user = user;
    await client.join(`user:${user.sub}`);
    await this.redis.set(`presence:${user.sub}`, 'online', 'EX', 45);
    this.server.emit('presence:update', { userId: user.sub, status: 'online' });
  }

  async handleDisconnect(client: Socket) {
    const user = client.data?.user as AuthenticatedUser | undefined;
    if (!user) return;
    await this.redis.del(`presence:${user.sub}`);
    this.server.emit('presence:update', {
      userId: user.sub,
      status: 'offline',
    });
  }

  @UseGuards(WsJwtGuard)
  @SubscribeMessage('presence:heartbeat')
  async handleHeartbeat(@ConnectedSocket() client: Socket) {
    const user = client.data.user as AuthenticatedUser;
    await this.redis.set(`presence:${user.sub}`, 'online', 'EX', 45);
    return { ok: true, ttlSeconds: 45 };
  }
}
