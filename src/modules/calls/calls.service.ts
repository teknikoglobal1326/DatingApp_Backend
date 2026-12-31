import { InjectQueue } from '@nestjs/bullmq';
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Queue } from 'bullmq';
import Redis from 'ioredis';
import { Repository } from 'typeorm';
import { CALL_WATCHDOG_QUEUE } from '../../infrastructure/queue/queue.module';
import { RealtimeBridgeService } from '../../infrastructure/realtime-bridge/realtime-bridge.service';
import { REDIS_CLIENT } from '../../infrastructure/redis/redis.module';
import { CallWatchdogJobData } from '../../worker/call-watchdog.processor';
import { BillingService } from '../billing/billing.service';
import { CommissionService } from '../commission/commission.service';
import { HostEntity } from '../hosts/entities/host.entity';
import { CallSessionEntity } from './entities/call-session.entity';

@Injectable()
export class CallsService {
  constructor(
    @InjectRepository(CallSessionEntity)
    private readonly callRepo: Repository<CallSessionEntity>,
    @InjectRepository(HostEntity)
    private readonly hostRepo: Repository<HostEntity>,
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
    @InjectQueue(CALL_WATCHDOG_QUEUE)
    private readonly callQueue: Queue<CallWatchdogJobData>,
    private readonly realtime: RealtimeBridgeService,
    private readonly billingService: BillingService,
    private readonly commissionService: CommissionService,
  ) {}

  async initiateCall(params: {
    customerId: string;
    customerName: string;
    hostId: string;
  }) {
    const host = await this.hostRepo.findOne({ where: { id: params.hostId } });
    if (!host || host.approvalStatus !== 'approved') {
      throw new NotFoundException('Host not available');
    }

    // Prevent simultaneous double-booking of the same host
    const lockKey = `lock:host:${host.id}:busy`;
    const acquired = await this.redis.set(lockKey, params.customerId, 'EX', 60, 'NX');
    if (!acquired) {
      throw new ConflictException('Host is currently in another call');
    }

    const slab = await this.commissionService.getFirstSlab(host.level, 'video');
    if (!slab) {
      await this.redis.del(lockKey);
      throw new BadRequestException('No video slab configured');
    }

    try {
      // Reserve Minute 1 coins before ringing
      await this.billingService.reserveCoins(
        params.customerId,
        BigInt(slab.userPriceCoins),
      );
    } catch (err) {
      await this.redis.del(lockKey);
      throw err;
    }

    const call = await this.callRepo.save(
      this.callRepo.create({
        customerId: params.customerId,
        customerName: params.customerName,
        hostId: host.id,
        hostName: host.name,
        hostLevelSnapshot: host.level,
        slabLabelSnapshot: slab.durationLabel,
        userPriceCoinsSnapshot: slab.userPriceCoins,
        hostEarningCoinsSnapshot: slab.hostEarningCoins,
        status: 'ringing',
      }),
    );

    this.realtime.emitToUser('/call-signal', host.id, 'call:incoming', {
      callId: call.id,
      customerId: params.customerId,
      customerName: params.customerName,
    });

    await this.callQueue.add(
      'check_auto_accept',
      { type: 'check_auto_accept', callId: call.id },
      { delay: 10_000 },
    );

    return call;
  }

  async acceptCall(callId: string) {
    const result = await this.callRepo
      .createQueryBuilder()
      .update(CallSessionEntity)
      .set({ status: 'accepted' })
      .where('id = :id AND status = :status', { id: callId, status: 'ringing' })
      .execute();

    if (!result.affected) {
      throw new ConflictException('Call is no longer ringing');
    }
    return this.callRepo.findOne({ where: { id: callId } });
  }

  async markMediaJoined(callId: string, party: 'customer' | 'host') {
    const call = await this.callRepo.findOne({ where: { id: callId } });
    if (!call) throw new NotFoundException('Call not found');

    if (party === 'customer') call.customerJoined = true;
    if (party === 'host') call.hostJoined = true;

    // Billing starts ONLY once both parties are connected in RTC channel
    if (call.customerJoined && call.hostJoined && call.status === 'accepted') {
      call.status = 'active';
      call.startedAt = new Date();
      await this.redis.set(`call:${call.id}:alive:${call.customerId}`, '1', 'EX', 30);
      await this.redis.set(`call:${call.id}:alive:${call.hostId}`, '1', 'EX', 30);
      await this.callQueue.add(
        'minute_tick',
        { type: 'minute_tick', callId: call.id, minuteIndex: 1 },
        { delay: 60_000 },
      );
    }
    return this.callRepo.save(call);
  }

  async heartbeat(callId: string, userId: string) {
    await this.redis.set(`call:${callId}:alive:${userId}`, '1', 'EX', 30);
    return { alive: true, ttlSeconds: 30 };
  }

  async settleMinute(callId: string, minuteIndex: number) {
    const call = await this.callRepo.findOne({ where: { id: callId } });
    if (!call || call.status !== 'active') {
      throw new BadRequestException('Call is not active');
    }

    const tx = await this.billingService.settleServiceCharge({
      serviceType: 'Video Call',
      customerId: call.customerId,
      customerName: call.customerName,
      hostId: call.hostId,
      hostName: call.hostName,
      hostLevel: call.hostLevelSnapshot,
      slabOrItem: `${call.slabLabelSnapshot} (Min ${minuteIndex})`,
      userPaidCoins: BigInt(call.userPriceCoinsSnapshot),
      hostCreditedCoins: BigInt(call.hostEarningCoinsSnapshot),
      referenceId: call.id,
      idempotencyKey: `call:${call.id}:min:${minuteIndex}`,
      releaseFromHold: minuteIndex === 1,
    });

    call.billedMinutes = Math.max(call.billedMinutes, minuteIndex);
    await this.callRepo.save(call);
    return tx;
  }

  async endCall(callId: string, endReason: string) {
    const call = await this.callRepo.findOne({ where: { id: callId } });
    if (!call) throw new NotFoundException('Call not found');

    const res = await this.callRepo
      .createQueryBuilder()
      .update(CallSessionEntity)
      .set({
        status: 'ended',
        endReason,
        endedAt: new Date(),
      })
      .where('id = :id AND status IN (:...statuses)', {
        id: callId,
        statuses: ['ringing', 'accepted', 'active', 'reconnecting'],
      })
      .execute();

    if (res.affected) {
      await this.redis.del(`lock:host:${call.hostId}:busy`);
      // Release unused Minute-1 hold if call ended before billing Minute 1
      if (call.billedMinutes === 0) {
        await this.billingService.releaseHold(
          call.customerId,
          BigInt(call.userPriceCoinsSnapshot),
        );
      }
    }

    return this.callRepo.findOne({ where: { id: callId } });
  }
}
