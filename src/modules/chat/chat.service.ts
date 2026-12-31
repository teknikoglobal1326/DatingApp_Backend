import { InjectQueue } from '@nestjs/bullmq';
import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Queue } from 'bullmq';
import Redis from 'ioredis';
import { Repository } from 'typeorm';
import { CHAT_WATCHDOG_QUEUE } from '../../infrastructure/queue/queue.module';
import { REDIS_CLIENT } from '../../infrastructure/redis/redis.module';
import { ChatTickJobData } from '../../worker/chat-watchdog.processor';
import { BillingService } from '../billing/billing.service';
import { CommissionService } from '../commission/commission.service';
import { HostEntity } from '../hosts/entities/host.entity';
import { ChatSessionEntity } from './entities/chat-session.entity';

@Injectable()
export class ChatService {
  constructor(
    @InjectRepository(ChatSessionEntity)
    private readonly chatRepo: Repository<ChatSessionEntity>,
    @InjectRepository(HostEntity)
    private readonly hostRepo: Repository<HostEntity>,
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
    @InjectQueue(CHAT_WATCHDOG_QUEUE)
    private readonly chatQueue: Queue<ChatTickJobData>,
    private readonly commissionService: CommissionService,
    private readonly billingService: BillingService,
  ) {}

  static sanitizeAntiPoaching(text: string): string {
    // Mask phone numbers (7+ consecutive digits) and WhatsApp/Telegram keywords
    return text
      .replace(/\b\d{7,15}\b/g, '[masked-number]')
      .replace(/\b(whatsapp|telegram|insta|instagram)\b/gi, '[blocked-word]');
  }

  async startChatSession(params: {
    customerId: string;
    customerName: string;
    hostId: string;
  }) {
    const host = await this.hostRepo.findOne({ where: { id: params.hostId } });
    if (!host || host.approvalStatus !== 'approved') {
      throw new NotFoundException('Host not found');
    }

    const slab = await this.commissionService.getFirstSlab(host.level, 'chat');
    if (!slab) throw new BadRequestException('No chat slab configured');

    return this.chatRepo.save(
      this.chatRepo.create({
        customerId: params.customerId,
        customerName: params.customerName,
        hostId: host.id,
        hostName: host.name,
        hostLevelSnapshot: host.level,
        userPriceCoinsPerMin: slab.userPriceCoins,
        hostEarningCoinsPerMin: slab.hostEarningCoins,
        status: 'requested',
      }),
    );
  }

  async markHostReplied(sessionId: string) {
    const session = await this.chatRepo.findOne({ where: { id: sessionId } });
    if (!session) throw new NotFoundException('Chat session not found');
    const firstReply = !session.hostReplied;
    session.hostReplied = true;
    session.status = 'active';
    session.lastMessageAt = new Date();
    const saved = await this.chatRepo.save(session);

    await this.redis.set(
      `chat:${sessionId}:last_activity`,
      String(Date.now()),
      'EX',
      600,
    );

    if (firstReply) {
      await this.chatQueue.add(
        'chat_minute_tick',
        { sessionId, minuteIndex: 1 },
        { delay: 60_000 },
      );
    }

    return saved;
  }

  async settleChatMinute(sessionId: string, minuteIndex: number) {
    const session = await this.chatRepo.findOne({ where: { id: sessionId } });
    if (!session || session.status !== 'active' || !session.hostReplied) {
      throw new BadRequestException('Paid chat billing not active');
    }

    const tx = await this.billingService.settleServiceCharge({
      serviceType: '1:1 Chat',
      customerId: session.customerId,
      customerName: session.customerName,
      hostId: session.hostId,
      hostName: session.hostName,
      hostLevel: session.hostLevelSnapshot,
      slabOrItem: `Per-Min Chat (Min ${minuteIndex})`,
      userPaidCoins: BigInt(session.userPriceCoinsPerMin),
      hostCreditedCoins: BigInt(session.hostEarningCoinsPerMin),
      referenceId: session.id,
      idempotencyKey: `chat:${session.id}:min:${minuteIndex}`,
    });

    session.billedMinutes = Math.max(session.billedMinutes, minuteIndex);
    await this.chatRepo.save(session);
    return tx;
  }
}
