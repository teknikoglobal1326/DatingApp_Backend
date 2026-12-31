import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { Logger } from 'nestjs-pino';
import { RedisIoAdapter } from './realtime/redis-io.adapter';
import { WsAppModule } from './ws-app.module';

async function bootstrapWs() {
  const app = await NestFactory.create(WsAppModule, { bufferLogs: true });
  app.useLogger(app.get(Logger));

  const configService = app.get(ConfigService);
  const wsPort = configService.get<number>('app.wsPort', 3001);

  const redisIoAdapter = new RedisIoAdapter(app, configService);
  try {
    await redisIoAdapter.connectToRedis();
  } catch {
    // Falls back to single-node adapter if Redis is not running locally
  }
  app.useWebSocketAdapter(redisIoAdapter);

  await app.listen(wsPort);
}

void bootstrapWs();
