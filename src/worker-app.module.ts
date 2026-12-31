import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LoggerModule } from 'nestjs-pino';
import { appConfig, databaseConfig, redisConfig } from './config/configuration';
import { DatabaseModule } from './database/database.module';
import { QueueModule } from './infrastructure/queue/queue.module';
import { RealtimeBridgeService } from './infrastructure/realtime-bridge/realtime-bridge.service';
import { RedisModule } from './infrastructure/redis/redis.module';
import { AuditLogsModule } from './modules/audit-logs/audit-logs.module';
import { BillingModule } from './modules/billing/billing.module';
import { CallsModule } from './modules/calls/calls.module';
import { CallSessionEntity } from './modules/calls/entities/call-session.entity';
import { ChatModule } from './modules/chat/chat.module';
import { ChatSessionEntity } from './modules/chat/entities/chat-session.entity';
import { CommissionModule } from './modules/commission/commission.module';
import { WalletModule } from './modules/wallet/wallet.module';
import { CallWatchdogProcessor } from './worker/call-watchdog.processor';
import { ChatWatchdogProcessor } from './worker/chat-watchdog.processor';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [appConfig, databaseConfig, redisConfig],
    }),
    LoggerModule.forRoot({
      pinoHttp: {
        level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
      },
    }),
    DatabaseModule,
    RedisModule,
    QueueModule,
    AuditLogsModule,
    WalletModule,
    BillingModule,
    CommissionModule,
    CallsModule,
    ChatModule,
    TypeOrmModule.forFeature([CallSessionEntity, ChatSessionEntity]),
  ],
  providers: [
    RealtimeBridgeService,
    CallWatchdogProcessor,
    ChatWatchdogProcessor,
  ],
})
export class WorkerAppModule {}
