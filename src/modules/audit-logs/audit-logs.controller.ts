import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  RequireAudience,
  RequirePermissions,
} from '../../common/decorators/auth.decorators';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { AuditLogsService } from './audit-logs.service';

@ApiTags('Admin Audit Logs')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@RequireAudience('admin')
@Controller('admin/audit-logs')
export class AuditLogsController {
  constructor(private readonly auditLogsService: AuditLogsService) {}

  @Get()
  @RequirePermissions('reports:view')
  list(
    @Query('kind') kind?: string,
    @Query('search') search?: string,
    @Query('limit') limit?: string,
  ) {
    return this.auditLogsService.findAll({
      kind,
      search,
      limit: limit ? parseInt(limit, 10) : 100,
    });
  }
}
