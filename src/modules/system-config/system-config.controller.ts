import {
  Body,
  Controller,
  Delete,
  Get,
  OnModuleInit,
  Param,
  Patch,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { InjectRepository } from '@nestjs/typeorm';
import { IsBoolean, IsIn, IsInt, IsString, Min } from 'class-validator';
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
import { PlatformSettingEntity } from '../commission/entities/platform-setting.entity';
import { FaceFilterEntity } from './entities/face-filter.entity';

class CreateFilterDto {
  @IsString()
  name: string;

  @IsIn(['Beauty', 'Neon AR', 'Fun'])
  category: 'Beauty' | 'Neon AR' | 'Fun';
}

class DeleteFilterDto {
  @IsString()
  reason: string;
}

class UpdateCallSettingsDto {
  @IsBoolean()
  autoAcceptEnabled: boolean;

  @IsInt()
  @Min(3)
  autoAcceptSeconds: number;

  @IsInt()
  @Min(5)
  heartbeatSeconds: number;

  @IsInt()
  @Min(10)
  reconnectGraceSeconds: number;
}

@ApiTags('Admin System Config')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@RequireAudience('admin')
@Controller('admin/system-config')
export class SystemConfigController implements OnModuleInit {
  constructor(
    @InjectRepository(FaceFilterEntity)
    private readonly filterRepo: Repository<FaceFilterEntity>,
    @InjectRepository(PlatformSettingEntity)
    private readonly settingRepo: Repository<PlatformSettingEntity>,
    private readonly auditLogs: AuditLogsService,
  ) {}

  async onModuleInit() {
    if ((await this.filterRepo.count()) === 0) {
      await this.filterRepo.save([
        { name: 'Soft Glow Beauty', category: 'Beauty', active: true },
        { name: 'Magenta Neon Aura', category: 'Neon AR', active: true },
        { name: 'Sparkle Heart Crown', category: 'Fun', active: true },
      ]);
    }
    const callCfg = await this.settingRepo.findOne({ where: { key: 'call_settings' } });
    if (!callCfg) {
      await this.settingRepo.save({
        key: 'call_settings',
        value: JSON.stringify({
          autoAcceptEnabled: true,
          autoAcceptSeconds: 10,
          heartbeatSeconds: 15,
          reconnectGraceSeconds: 30,
        }),
      });
    }
  }

  @Get('face-filters')
  @RequirePermissions('filters:view')
  listFilters() {
    return this.filterRepo.find({ order: { createdAt: 'ASC' } });
  }

  @Post('face-filters')
  @RequirePermissions('filters:create')
  createFilter(@Body() dto: CreateFilterDto) {
    return this.filterRepo.save(this.filterRepo.create({ ...dto, active: true }));
  }

  @Patch('face-filters/:id/toggle')
  @RequirePermissions('filters:edit')
  async toggleFilter(@Param('id') id: string) {
    const f = await this.filterRepo.findOne({ where: { id } });
    if (f) {
      f.active = !f.active;
      return this.filterRepo.save(f);
    }
    return null;
  }

  @Delete('face-filters/:id')
  @RequirePermissions('filters:delete')
  async deleteFilter(
    @Param('id') id: string,
    @Body() dto: DeleteFilterDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const f = await this.filterRepo.findOne({ where: { id } });
    await this.filterRepo.softDelete(id);
    await this.auditLogs.log({
      kind: 'Deletion',
      actorId: user.sub,
      actorName: user.name ?? user.email ?? 'Admin',
      actorRole: user.roleName ?? 'Admin',
      module: 'Face Filters',
      action: 'DELETED_FILTER',
      target: f?.name ?? id,
      details: `Reason: ${dto.reason}`,
      severity: 'High',
    });
    return { deleted: true };
  }

  @Get('call-settings')
  @RequirePermissions('call_settings:view')
  async getCallSettings() {
    const row = await this.settingRepo.findOne({ where: { key: 'call_settings' } });
    return row ? JSON.parse(row.value) : null;
  }

  @Put('call-settings')
  @RequirePermissions('call_settings:edit')
  async updateCallSettings(
    @Body() dto: UpdateCallSettingsDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    await this.settingRepo.save({
      key: 'call_settings',
      value: JSON.stringify(dto),
    });
    await this.auditLogs.log({
      actorId: user.sub,
      actorName: user.name ?? user.email ?? 'Admin',
      actorRole: user.roleName ?? 'Admin',
      module: 'Call Settings',
      action: 'UPDATED_CALL_SETTINGS',
      target: `${dto.autoAcceptSeconds}s Auto-Accept`,
      details: JSON.stringify(dto),
    });
    return dto;
  }
}
