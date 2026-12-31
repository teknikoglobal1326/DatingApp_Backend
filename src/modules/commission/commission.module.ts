import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CommissionController } from './commission.controller';
import { CommissionService } from './commission.service';
import { CommissionSlabEntity } from './entities/commission-slab.entity';
import { HostLevelEntity } from './entities/host-level.entity';
import { PlatformSettingEntity } from './entities/platform-setting.entity';
import { WalletTierEntity } from './entities/wallet-tier.entity';

@Global()
@Module({
  imports: [
    TypeOrmModule.forFeature([
      HostLevelEntity,
      CommissionSlabEntity,
      WalletTierEntity,
      PlatformSettingEntity,
    ]),
  ],
  controllers: [CommissionController],
  providers: [CommissionService],
  exports: [CommissionService],
})
export class CommissionModule {}
