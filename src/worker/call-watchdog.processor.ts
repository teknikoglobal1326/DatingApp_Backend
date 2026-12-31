import { InjectQueue, Processor, WorkerHost } from '@nestjs/bullmq';
import { Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Job, Queue } from 'bullmq';
import Redis from 'ioredis';
import { Repository } from 'typeorm';
import { CALL_WATCHDOG_QUEUE } from '../infrastructure/queue/queue.module';
import { RealtimeBridgeService } from '../infrastructure/realtime-bridge/realtime-bridge.service';
import { REDIS_CLIENT } from '../infrastructure/redis/redis.module';
import { CallsService } from '../modules/calls/calls.service';
import { CallSessionEntity } from '../modules/calls/entities/call-session.entity';

export type CallWatchdogJobData =
  | { type: 'check_auto_accept'; callId: string }
  | { type: 'check_media_join'; callId: string }
  | { type: 'minute_tick'; callId: string; minuteIndex: number }
  | { type: 'grace_timeout'; callId: string };

@Processor(CALL_WATCHDOG_QUEUE)
export class CallWatchdogProcessor extends WorkerHost {
  constructor(
    @InjectRepository(CallSessionEntity)
    private readonly callRepo: Repository<CallSessionEntity>,
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
    @InjectQueue(CALL_WATCHDOG_QUEUE)
    private readonly callQueue: Queue<CallWatchdogJobData>,
    private readonly callsService: CallsService,
    private readonly realtime: RealtimeBridgeService,
  ) {
    super();
  }

  async process(job: Job<CallWatchdogJobData>): Promise<void> {
    const { data } = job;
    const call = await this.callRepo.findOne({ where: { id: data.callId } });
    if (!call) return;

    if (data.type === 'check_auto_accept') {
      if (call.status !== 'ringing') return;

      const hostOnline = await this.redis.get(`presence:${call.hostId}`);
      const ringAck = await this.redis.get(
        `call:${call.id}:ring_ack:${call.hostId}`,
      );

      if (hostOnline && ringAck) {
        await this.callsService.acceptCall(call.id);
        this.realtime.emitToUser('/call-signal', call.customerId, 'call:accepted', {
          callId: call.id,
          autoAccepted: true,
        });
        this.realtime.emitToUser('/call-signal', call.hostId, 'call:accepted', {
          callId: call.id,
          autoAccepted: true,
        });
        await this.callQueue.add(
          'check_media_join',
          { type: 'check_media_join', callId: call.id },
          { delay: 20_000 },
        );
      } else {
        await this.callsService.endCall(call.id, 'missed');
        this.realtime.emitToUser('/call-signal', call.customerId, 'call:ended', {
          callId: call.id,
          reason: 'missed',
        });
      }
      return;
    }

    if (data.type === 'check_media_join') {
      if (call.status === 'accepted' && (!call.customerJoined || !call.hostJoined)) {
        await this.callsService.endCall(call.id, 'failed_to_connect');
        this.realtime.emitToUser('/call-signal', call.customerId, 'call:ended', {
          callId: call.id,
          reason: 'failed_to_connect',
        });
        this.realtime.emitToUser('/call-signal', call.hostId, 'call:ended', {
          callId: call.id,
          reason: 'failed_to_connect',
        });
      }
      return;
    }

    if (data.type === 'minute_tick') {
      if (call.status !== 'active') return;

      const custAlive = await this.redis.get(
        `call:${call.id}:alive:${call.customerId}`,
      );
      const hostAlive = await this.redis.get(
        `call:${call.id}:alive:${call.hostId}`,
      );

      if (!custAlive || !hostAlive) {
        // Pause billing and enter 30s reconnect grace window
        call.status = 'reconnecting';
        await this.callRepo.save(call);
        this.realtime.emitToUser('/call-signal', call.customerId, 'call:reconnecting', {
          callId: call.id,
        });
        this.realtime.emitToUser('/call-signal', call.hostId, 'call:reconnecting', {
          callId: call.id,
        });
        await this.callQueue.add(
          'grace_timeout',
          { type: 'grace_timeout', callId: call.id },
          { delay: 30_000 },
        );
        return;
      }

      try {
        await this.callsService.settleMinute(call.id, data.minuteIndex);
        await this.callQueue.add(
          'minute_tick',
          {
            type: 'minute_tick',
            callId: call.id,
            minuteIndex: data.minuteIndex + 1,
          },
          { delay: 60_000 },
        );
      } catch {
        await this.callsService.endCall(call.id, 'insufficient_balance');
        this.realtime.emitToUser('/call-signal', call.customerId, 'call:ended', {
          callId: call.id,
          reason: 'insufficient_balance',
        });
        this.realtime.emitToUser('/call-signal', call.hostId, 'call:ended', {
          callId: call.id,
          reason: 'insufficient_balance',
        });
      }
      return;
    }

    if (data.type === 'grace_timeout') {
      if (call.status === 'reconnecting') {
        await this.callsService.endCall(call.id, 'network_drop');
        this.realtime.emitToUser('/call-signal', call.customerId, 'call:ended', {
          callId: call.id,
          reason: 'network_drop',
        });
        this.realtime.emitToUser('/call-signal', call.hostId, 'call:ended', {
          callId: call.id,
          reason: 'network_drop',
        });
      }
    }
  }
}
