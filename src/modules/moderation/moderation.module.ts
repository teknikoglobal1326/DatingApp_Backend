import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ModerationReportEntity } from './entities/moderation-report.entity';
import { ModerationController } from './moderation.controller';

@Module({
  imports: [TypeOrmModule.forFeature([ModerationReportEntity])],
  controllers: [ModerationController],
})
export class ModerationModule {}
