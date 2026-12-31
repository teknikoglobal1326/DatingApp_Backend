import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HostEntity } from '../hosts/entities/host.entity';
import { DiscoveryController } from './discovery.controller';
import { DiscoveryService } from './discovery.service';
import { HostFollowEntity } from './entities/host-follow.entity';
import { HostSkipEntity } from './entities/host-skip.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([HostEntity, HostFollowEntity, HostSkipEntity]),
  ],
  controllers: [DiscoveryController],
  providers: [DiscoveryService],
  exports: [DiscoveryService],
})
export class DiscoveryModule {}
