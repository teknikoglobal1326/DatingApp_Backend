import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { LoggerModule } from 'nestjs-pino';
import {
  appConfig,
  databaseConfig,
  integrationsConfig,
  jwtConfig,
  redisConfig,
} from './config/configuration';
import { DatabaseModule } from './database/database.module';
import { QueueModule } from './infrastructure/queue/queue.module';
import { RealtimeBridgeModule } from './infrastructure/realtime-bridge/realtime-bridge.module';
import { RedisModule } from './infrastructure/redis/redis.module';
import { AdminModule } from './modules/admin/admin.module';
import { AgenciesModule } from './modules/agencies/agencies.module';
import { AuditLogsModule } from './modules/audit-logs/audit-logs.module';
import { AuthModule } from './modules/auth/auth.module';
import { BillingModule } from './modules/billing/billing.module';
import { CallsModule } from './modules/calls/calls.module';
import { ChatModule } from './modules/chat/chat.module';
import { CmsModule } from './modules/cms/cms.module';
import { CommissionModule } from './modules/commission/commission.module';
import { CustomersModule } from './modules/customers/customers.module';
import { DiscoveryModule } from './modules/discovery/discovery.module';
import { GiftsModule } from './modules/gifts/gifts.module';
import { HealthModule } from './modules/health/health.module';
import { HostsModule } from './modules/hosts/hosts.module';
import { ModerationModule } from './modules/moderation/moderation.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { ReportsModule } from './modules/reports/reports.module';
import { RtcModule } from './modules/rtc/rtc.module';
import { SupportModule } from './modules/support/support.module';
import { SystemConfigModule } from './modules/system-config/system-config.module';
import { UploadsModule } from './modules/uploads/uploads.module';
import { WalletModule } from './modules/wallet/wallet.module';
import { WithdrawalsModule } from './modules/withdrawals/withdrawals.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [
        appConfig,
        databaseConfig,
        redisConfig,
        jwtConfig,
        integrationsConfig,
      ],
    }),
    LoggerModule.forRoot({
      pinoHttp: {
        level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
        redact: ['req.headers.authorization', 'req.headers.cookie'],
      },
    }),
    DatabaseModule,
    RedisModule,
    QueueModule,
    RealtimeBridgeModule,
    AuditLogsModule,
    AdminModule,
    AuthModule,
    CustomersModule,
    AgenciesModule,
    HostsModule,
    UploadsModule,
    WalletModule,
    BillingModule,
    CommissionModule,
    CallsModule,
    ChatModule,
    GiftsModule,
    PaymentsModule,
    WithdrawalsModule,
    DiscoveryModule,
    RtcModule,
    NotificationsModule,
    ModerationModule,
    SupportModule,
    CmsModule,
    ReportsModule,
    SystemConfigModule,
    HealthModule,
  ],
})
export class AppModule {}
