import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HostEntity } from '../hosts/entities/host.entity';
import { CallsController } from './calls.controller';
import { CallsService } from './calls.service';
import { CallSessionEntity } from './entities/call-session.entity';

@Module({
  imports: [TypeOrmModule.forFeature([CallSessionEntity, HostEntity])],
  controllers: [CallsController],
  providers: [CallsService],
  exports: [CallsService],
})
export class CallsModule {}
