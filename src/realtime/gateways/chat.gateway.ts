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
import { ChatService } from '../../modules/chat/chat.service';
import { WsJwtGuard } from '../ws-jwt.guard';

@WebSocketGateway({ namespace: '/chat' })
export class ChatGateway implements OnGatewayConnection {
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
  @SubscribeMessage('chat:message')
  async handleMessage(
    @MessageBody()
    payload: {
      sessionId: string;
      toUserId: string;
      clientMsgId: string;
      text: string;
    },
    @ConnectedSocket() client: Socket,
  ) {
    const sender = client.data.user as AuthenticatedUser;

    // Deduplicate retries on brief network drops
    const dedupeKey = `chat:msg:${payload.clientMsgId}`;
    const isNew = await this.redis.set(dedupeKey, '1', 'EX', 300, 'NX');
    if (!isNew) {
      return { delivered: true, deduplicated: true };
    }

    const sanitizedText = ChatService.sanitizeAntiPoaching(payload.text);
    const msg = {
      sessionId: payload.sessionId,
      clientMsgId: payload.clientMsgId,
      fromUserId: sender.sub,
      toUserId: payload.toUserId,
      text: sanitizedText,
      sentAt: new Date().toISOString(),
    };

    // Update last activity timestamp in Redis for idle auto-close watchdog
    await this.redis.set(
      `chat:${payload.sessionId}:last_activity`,
      String(Date.now()),
      'EX',
      600,
    );

    this.server.to(`user:${payload.toUserId}`).emit('chat:message', msg);
    return { delivered: true, message: msg };
  }

  @UseGuards(WsJwtGuard)
  @SubscribeMessage('chat:typing')
  handleTyping(
    @MessageBody() payload: { toUserId: string; isTyping: boolean },
    @ConnectedSocket() client: Socket,
  ) {
    const sender = client.data.user as AuthenticatedUser;
    this.server.to(`user:${payload.toUserId}`).emit('chat:typing', {
      fromUserId: sender.sub,
      isTyping: payload.isTyping,
    });
  }

  @UseGuards(WsJwtGuard)
  @SubscribeMessage('chat:heartbeat')
  async handleChatHeartbeat(
    @MessageBody() payload: { sessionId: string },
    @ConnectedSocket() client: Socket,
  ) {
    const user = client.data.user as AuthenticatedUser;
    await this.redis.set(
      `chat:${payload.sessionId}:alive:${user.sub}`,
      '1',
      'EX',
      30,
    );
    return { alive: true };
  }
}
