import { Inject, Injectable } from '@nestjs/common';
import { Emitter } from '@socket.io/redis-emitter';
import Redis from 'ioredis';
import { REDIS_CLIENT } from '../redis/redis.module';

@Injectable()
export class RealtimeBridgeService {
  private readonly emitter: Emitter;

  constructor(@Inject(REDIS_CLIENT) redisClient: Redis) {
    this.emitter = new Emitter(redisClient);
  }

  emitToUser(namespace: string, userId: string, event: string, payload: unknown): void {
    this.emitter.of(namespace).to(`user:${userId}`).emit(event, payload);
  }

  emitToRoom(namespace: string, roomId: string, event: string, payload: unknown): void {
    this.emitter.of(namespace).to(`room:${roomId}`).emit(event, payload);
  }
}
