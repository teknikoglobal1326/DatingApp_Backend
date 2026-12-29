import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { Logger } from 'nestjs-pino';
import { WsAppModule } from './ws-app.module';

async function bootstrapWs() {
  const app = await NestFactory.create(WsAppModule, { bufferLogs: true });
  app.useLogger(app.get(Logger));

  const configService = app.get(ConfigService);
  const wsPort = configService.get<number>('app.wsPort', 3001);

  await app.listen(wsPort);
}

void bootstrapWs();
