import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { CallSignalGateway } from './gateways/call-signal.gateway';
import { ChatGateway } from './gateways/chat.gateway';
import { PresenceGateway } from './gateways/presence.gateway';
import { WsJwtGuard } from './ws-jwt.guard';

@Module({
  imports: [JwtModule.register({})],
  providers: [WsJwtGuard, PresenceGateway, CallSignalGateway, ChatGateway],
})
export class RealtimeModule {}
