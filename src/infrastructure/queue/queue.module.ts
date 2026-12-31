import { Global, Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ConfigService } from '@nestjs/config';

export const CALL_WATCHDOG_QUEUE = 'call-watchdog';
export const CHAT_WATCHDOG_QUEUE = 'chat-watchdog';

@Global()
@Module({
  imports: [
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        connection: {
          host: config.get<string>('redis.host', 'localhost'),
          port: config.get<number>('redis.port', 6379),
          password: config.get<string>('redis.password'),
        },
      }),
    }),
    BullModule.registerQueue(
      { name: CALL_WATCHDOG_QUEUE },
      { name: CHAT_WATCHDOG_QUEUE },
    ),
  ],
  exports: [BullModule],
})
export class QueueModule {}
