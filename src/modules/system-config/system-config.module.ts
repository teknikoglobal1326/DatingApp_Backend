import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PlatformSettingEntity } from '../commission/entities/platform-setting.entity';
import { FaceFilterEntity } from './entities/face-filter.entity';
import { SystemConfigController } from './system-config.controller';

@Module({
  imports: [TypeOrmModule.forFeature([FaceFilterEntity, PlatformSettingEntity])],
  controllers: [SystemConfigController],
})
export class SystemConfigModule {}
