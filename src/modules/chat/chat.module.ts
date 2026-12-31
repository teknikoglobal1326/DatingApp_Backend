import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HostEntity } from '../hosts/entities/host.entity';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';
import { ChatSessionEntity } from './entities/chat-session.entity';

@Module({
  imports: [TypeOrmModule.forFeature([ChatSessionEntity, HostEntity])],
  controllers: [ChatController],
  providers: [ChatService],
  exports: [ChatService],
})
export class ChatModule {}
