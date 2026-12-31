import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotificationEntity } from './entities/notification.entity';
import { PushTokenEntity } from './entities/push-token.entity';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    @InjectRepository(PushTokenEntity)
    private readonly tokenRepo: Repository<PushTokenEntity>,
    @InjectRepository(NotificationEntity)
    private readonly notifRepo: Repository<NotificationEntity>,
  ) {}

  async registerToken(params: {
    userId: string;
    platform: 'android' | 'ios' | 'web';
    fcmToken: string;
    voipToken?: string;
  }) {
    await this.tokenRepo.delete({ userId: params.userId, platform: params.platform });
    return this.tokenRepo.save(
      this.tokenRepo.create({
        userId: params.userId,
        platform: params.platform,
        fcmToken: params.fcmToken,
        voipToken: params.voipToken ?? null,
      }),
    );
  }

  async sendInAppAndPush(params: {
    userId: string;
    title: string;
    body: string;
    category?: string;
    highPriorityVoip?: boolean;
  }) {
    const saved = await this.notifRepo.save(
      this.notifRepo.create({
        userId: params.userId,
        title: params.title,
        body: params.body,
        category: params.category ?? 'system',
      }),
    );

    const tokens = await this.tokenRepo.find({ where: { userId: params.userId } });
    if (tokens.length > 0) {
      this.logger.debug(
        `Dispatching ${params.highPriorityVoip ? 'VoIP/High-Priority ' : ''}push to ${tokens.length} device(s) for ${params.userId}`,
      );
    }
    return saved;
  }

  listUserInbox(userId: string) {
    return this.notifRepo.find({
      where: { userId },
      order: { createdAt: 'DESC' },
      take: 50,
    });
  }
}
