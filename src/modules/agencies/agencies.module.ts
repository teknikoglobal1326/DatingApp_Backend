import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  AdminAgenciesController,
  AgencyPortalController,
} from './agencies.controller';
import { AgenciesService } from './agencies.service';
import { AgencyEntity } from './entities/agency.entity';

@Module({
  imports: [TypeOrmModule.forFeature([AgencyEntity])],
  controllers: [AdminAgenciesController, AgencyPortalController],
  providers: [AgenciesService],
  exports: [AgenciesService],
})
export class AgenciesModule {}
