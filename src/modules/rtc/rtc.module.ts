import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CallsModule } from '../calls/calls.module';
import { CallSessionEntity } from '../calls/entities/call-session.entity';
import { AgoraService } from './agora.service';
import { RtcController } from './rtc.controller';

@Module({
  imports: [CallsModule, TypeOrmModule.forFeature([CallSessionEntity])],
  controllers: [RtcController],
  providers: [AgoraService],
  exports: [AgoraService],
})
export class RtcModule {}
