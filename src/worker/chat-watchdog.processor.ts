import { InjectQueue, Processor, WorkerHost } from '@nestjs/bullmq';
import { Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Job, Queue } from 'bullmq';
import Redis from 'ioredis';
import { Repository } from 'typeorm';
import { CHAT_WATCHDOG_QUEUE } from '../infrastructure/queue/queue.module';
import { RealtimeBridgeService } from '../infrastructure/realtime-bridge/realtime-bridge.service';
import { REDIS_CLIENT } from '../infrastructure/redis/redis.module';
import { ChatService } from '../modules/chat/chat.service';
import { ChatSessionEntity } from '../modules/chat/entities/chat-session.entity';

export interface ChatTickJobData {
  sessionId: string;
  minuteIndex: number;
}

@Processor(CHAT_WATCHDOG_QUEUE)
export class ChatWatchdogProcessor extends WorkerHost {
  constructor(
    @InjectRepository(ChatSessionEntity)
    private readonly chatRepo: Repository<ChatSessionEntity>,
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
    @InjectQueue(CHAT_WATCHDOG_QUEUE)
    private readonly chatQueue: Queue<ChatTickJobData>,
    private readonly chatService: ChatService,
    private readonly realtime: RealtimeBridgeService,
  ) {
    super();
  }

  async process(job: Job<ChatTickJobData>): Promise<void> {
    const { sessionId, minuteIndex } = job.data;
    const session = await this.chatRepo.findOne({ where: { id: sessionId } });
    if (!session || session.status !== 'active' || !session.hostReplied) {
      return;
    }

    // Idle auto-pause if no messages for 2 minutes
    const lastActStr = await this.redis.get(`chat:${sessionId}:last_activity`);
    const lastAct = lastActStr ? parseInt(lastActStr, 10) : Date.now();
    if (Date.now() - lastAct > 120_000) {
      session.status = 'paused_idle';
      await this.chatRepo.save(session);
      this.realtime.emitToUser('/chat', session.customerId, 'chat:paused_idle', {
        sessionId,
      });
      this.realtime.emitToUser('/chat', session.hostId, 'chat:paused_idle', {
        sessionId,
      });
      return;
    }

    try {
      await this.chatService.settleChatMinute(sessionId, minuteIndex);
      await this.chatQueue.add(
        'chat_minute_tick',
        { sessionId, minuteIndex: minuteIndex + 1 },
        { delay: 60_000 },
      );
    } catch {
      session.status = 'ended';
      await this.chatRepo.save(session);
      this.realtime.emitToUser('/chat', session.customerId, 'chat:ended', {
        sessionId,
        reason: 'insufficient_balance',
      });
    }
  }
}
