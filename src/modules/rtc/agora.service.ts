import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Queue } from 'bullmq';
import { createHmac, timingSafeEqual } from 'crypto';
import { Repository } from 'typeorm';
import { CALL_WATCHDOG_QUEUE } from '../../infrastructure/queue/queue.module';
import { RealtimeBridgeService } from '../../infrastructure/realtime-bridge/realtime-bridge.service';
import { CallWatchdogJobData } from '../../worker/call-watchdog.processor';
import { CallsService } from '../calls/calls.service';
import { CallSessionEntity } from '../calls/entities/call-session.entity';

@Injectable()
export class AgoraService {
  constructor(
    private readonly configService: ConfigService,
    private readonly callsService: CallsService,
    private readonly realtime: RealtimeBridgeService,
    @InjectRepository(CallSessionEntity)
    private readonly callRepo: Repository<CallSessionEntity>,
    @InjectQueue(CALL_WATCHDOG_QUEUE)
    private readonly callQueue: Queue<CallWatchdogJobData>,
  ) {}

  issueRtcToken(callId: string, uid: string) {
    const appId = this.configService.get<string>('integrations.agoraAppId', '');
    const cert = this.configService.get<string>('integrations.agoraAppCertificate', '');
    const expiresAt = Math.floor(Date.now() / 1000) + 300; // 5 min short-lived token

    // Deterministic HMAC-signed token envelope (replace with agora-token RtcTokenBuilder2 in prod)
    const signature = createHmac('sha256', cert || 'dev-agora-cert')
      .update(`${appId}:${callId}:${uid}:${expiresAt}`)
      .digest('hex');

    return {
      provider: 'agora',
      appId: appId || 'dev_agora_app_id',
      channelName: callId,
      uid,
      token: `007${Buffer.from(`${callId}:${uid}:${expiresAt}:${signature}`).toString('base64')}`,
      expiresAt,
    };
  }

  async handleAgoraWebhook(
    rawBody: string,
    signature: string | undefined,
    body: {
      eventType?: number;
      payload?: {
        channelName?: string;
        uid?: string;
        reason?: number;
      };
    },
  ) {
    const secret = this.configService.get<string>(
      'integrations.agoraWebhookSecret',
      '',
    );
    if (secret) {
      const expected = createHmac('sha1', secret).update(rawBody).digest('hex');
      const expectedBuf = Buffer.from(expected, 'utf8');
      const actualBuf = Buffer.from(signature || '', 'utf8');
      if (
        expectedBuf.length !== actualBuf.length ||
        !timingSafeEqual(expectedBuf, actualBuf)
      ) {
        throw new UnauthorizedException('Invalid Agora webhook signature');
      }
    }

    const callId = body.payload?.channelName;
    const uid = body.payload?.uid;
    if (!callId) return { ignored: true };

    const call = await this.callRepo.findOne({ where: { id: callId } });
    if (!call) return { ignored: true };

    // 103: User joined channel
    if (body.eventType === 103 && uid) {
      const party = uid === call.hostId ? 'host' : 'customer';
      await this.callsService.markMediaJoined(callId, party);
      return { processed: 'joined', party };
    }

    // 104: User left channel (reason 1 = intentional quit; otherwise network/battery drop)
    if (body.eventType === 104) {
      if (body.payload?.reason === 1) {
        await this.callsService.endCall(callId, 'user_hangup');
        this.realtime.emitToUser('/call-signal', call.customerId, 'call:ended', {
          callId,
          reason: 'user_hangup',
        });
        this.realtime.emitToUser('/call-signal', call.hostId, 'call:ended', {
          callId,
          reason: 'user_hangup',
        });
      } else if (call.status === 'active') {
        call.status = 'reconnecting';
        await this.callRepo.save(call);
        this.realtime.emitToUser('/call-signal', call.customerId, 'call:reconnecting', {
          callId,
        });
        this.realtime.emitToUser('/call-signal', call.hostId, 'call:reconnecting', {
          callId,
        });
        await this.callQueue.add(
          'grace_timeout',
          { type: 'grace_timeout', callId },
          { delay: 30_000 },
        );
      }
      return { processed: 'left', reason: body.payload?.reason };
    }

    return { received: true };
  }
}
