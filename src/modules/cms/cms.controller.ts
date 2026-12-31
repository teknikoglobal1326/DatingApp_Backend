import { Body, Controller, Get, Param, Put, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { InjectRepository } from '@nestjs/typeorm';
import { IsString } from 'class-validator';
import { Repository } from 'typeorm';
import {
  RequireAudience,
  RequirePermissions,
} from '../../common/decorators/auth.decorators';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { CmsPageEntity } from './entities/cms-page.entity';

class UpsertCmsDto {
  @IsString()
  title: string;

  @IsString()
  content: string;
}

@ApiTags('CMS')
@Controller('cms')
export class CmsController {
  constructor(
    @InjectRepository(CmsPageEntity)
    private readonly repo: Repository<CmsPageEntity>,
  ) {}

  @Get(':slug')
  getPage(@Param('slug') slug: string, @Query('lang') lang = 'en') {
    return this.repo.findOne({ where: { slug, lang } });
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequireAudience('admin')
  @RequirePermissions('settings:edit')
  @Put('admin/:slug')
  upsert(
    @Param('slug') slug: string,
    @Query('lang') lang = 'en',
    @Body() dto: UpsertCmsDto,
  ) {
    return this.repo.save(this.repo.create({ slug, lang, ...dto }));
  }
}
