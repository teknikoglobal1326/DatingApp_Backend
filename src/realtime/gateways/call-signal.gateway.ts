import { Inject, UseGuards } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import Redis from 'ioredis';
import { Server, Socket } from 'socket.io';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { REDIS_CLIENT } from '../../infrastructure/redis/redis.module';
import { WsJwtGuard } from '../ws-jwt.guard';

@WebSocketGateway({ namespace: '/call-signal' })
export class CallSignalGateway implements OnGatewayConnection {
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
  }

  @UseGuards(WsJwtGuard)
  @SubscribeMessage('call:ring_ack')
  async handleRingAck(
    @MessageBody() payload: { callId: string },
    @ConnectedSocket() client: Socket,
  ) {
    const user = client.data.user as AuthenticatedUser;
    await this.redis.set(
      `call:${payload.callId}:ring_ack:${user.sub}`,
      '1',
      'EX',
      30,
    );
    return { ack: true };
  }

  @UseGuards(WsJwtGuard)
  @SubscribeMessage('call:heartbeat')
  async handleCallHeartbeat(
    @MessageBody() payload: { callId: string },
    @ConnectedSocket() client: Socket,
  ) {
    const user = client.data.user as AuthenticatedUser;
    await this.redis.set(
      `call:${payload.callId}:alive:${user.sub}`,
      '1',
      'EX',
      30,
    );
    return { alive: true, ttlSeconds: 30 };
  }
}
