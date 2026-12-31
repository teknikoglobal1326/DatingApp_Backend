import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { InjectRepository } from '@nestjs/typeorm';
import { IsIn, IsOptional, IsString } from 'class-validator';
import { Repository } from 'typeorm';
import {
  RequireAudience,
  RequirePermissions,
} from '../../common/decorators/auth.decorators';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { ModerationReportEntity } from './entities/moderation-report.entity';

class CreateReportDto {
  @IsString()
  targetId: string;

  @IsIn(['user', 'host', 'message', 'call'])
  targetType: 'user' | 'host' | 'message' | 'call';

  @IsString()
  reason: string;
}

class ActionReportDto {
  @IsIn(['actioned', 'dismissed'])
  status: 'actioned' | 'dismissed';

  @IsOptional()
  @IsString()
  actionTaken?: string;
}

@ApiTags('Moderation')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('moderation')
export class ModerationController {
  constructor(
    @InjectRepository(ModerationReportEntity)
    private readonly repo: Repository<ModerationReportEntity>,
    private readonly auditLogs: AuditLogsService,
  ) {}

  @Post('reports')
  submitReport(
    @Body() dto: CreateReportDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.repo.save(
      this.repo.create({ reporterId: user.sub, ...dto, status: 'open' }),
    );
  }

  @Get('admin/reports')
  @RequireAudience('admin')
  @RequirePermissions('reports:view')
  listAdmin(@Query('status') status?: string) {
    return this.repo.find({
      where: status && status !== 'all' ? { status: status as ModerationReportEntity['status'] } : {},
      order: { createdAt: 'DESC' },
      take: 100,
    });
  }

  @Patch('admin/reports/:id')
  @RequireAudience('admin')
  @RequirePermissions('reports:edit')
  async actionReport(
    @Param('id') id: string,
    @Body() dto: ActionReportDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    await this.repo.update(id, {
      status: dto.status,
      actionTaken: dto.actionTaken ?? null,
    });
    await this.auditLogs.log({
      actorId: user.sub,
      actorName: user.name ?? user.email ?? 'Admin',
      actorRole: user.roleName ?? 'Admin',
      module: 'Moderation',
      action: `REPORT_${dto.status.toUpperCase()}`,
      target: id,
      details: dto.actionTaken || dto.status,
    });
    return this.repo.findOne({ where: { id } });
  }
}
