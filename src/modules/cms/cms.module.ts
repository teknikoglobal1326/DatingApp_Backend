import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CmsController } from './cms.controller';
import { CmsPageEntity } from './entities/cms-page.entity';

@Module({
  imports: [TypeOrmModule.forFeature([CmsPageEntity])],
  controllers: [CmsController],
})
export class CmsModule {}
