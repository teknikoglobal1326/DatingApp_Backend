import { Body, Controller, Get, Param, Patch, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString } from 'class-validator';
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
import { HostApprovalStatus } from './entities/host.entity';
import { HostsService } from './hosts.service';

class HostApprovalDto {
  @IsIn(['approved', 'rejected'])
  approvalStatus: HostApprovalStatus;

  @IsOptional()
  @IsString()
  reason?: string;
}

class OverrideImageDto {
  @IsOptional()
  @IsString()
  adminOverrideImageUrl?: string | null;
}

@ApiTags('Admin Hosts')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@RequireAudience('admin')
@Controller('admin/hosts')
export class HostsController {
  constructor(private readonly hostsService: HostsService) {}

  @Get()
  @RequirePermissions('hosts:view')
  list(
    @Query('search') search?: string,
    @Query('approvalStatus') approvalStatus?: string,
    @Query('status') status?: string,
    @Query('level') level?: string,
  ) {
    return this.hostsService.findAll({
      search,
      approvalStatus,
      status,
      level: level ? parseInt(level, 10) : undefined,
    });
  }

  @Get(':id')
  @RequirePermissions('hosts:view')
  detail(@Param('id') id: string) {
    return this.hostsService.findById(id);
  }

  @Patch(':id/approval')
  @RequirePermissions('approvals:approve')
  approve(
    @Param('id') id: string,
    @Body() dto: HostApprovalDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.hostsService.setApprovalStatus(
      id,
      dto.approvalStatus,
      dto.reason,
      user,
    );
  }

  @Patch(':id/override-image')
  @RequirePermissions('hosts:edit')
  overrideImage(
    @Param('id') id: string,
    @Body() dto: OverrideImageDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.hostsService.setOverrideImage(
      id,
      dto.adminOverrideImageUrl ?? null,
      user,
    );
  }
}
