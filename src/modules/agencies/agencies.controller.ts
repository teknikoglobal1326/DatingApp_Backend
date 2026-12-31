import { Body, Controller, Get, Param, Patch, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsIn } from 'class-validator';
import {
  RequireAudience,
  RequirePermissions,
} from '../../common/decorators/auth.decorators';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../../common/decorators/current-user.decorator';
import { AgencyScopeGuard } from '../../common/guards/agency-scope.guard';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { AgenciesService } from './agencies.service';
import { AgencyStatus } from './entities/agency.entity';

class UpdateAgencyStatusDto {
  @IsIn(['pending', 'verified', 'rejected', 'suspended'])
  status: AgencyStatus;
}

@ApiTags('Admin Agencies')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@RequireAudience('admin')
@Controller('admin/agencies')
export class AdminAgenciesController {
  constructor(private readonly agenciesService: AgenciesService) {}

  @Get()
  @RequirePermissions('agencies:view')
  list(@Query('search') search?: string, @Query('status') status?: string) {
    return this.agenciesService.findAll({ search, status });
  }

  @Patch(':id/status')
  @RequirePermissions('agencies:edit')
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateAgencyStatusDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.agenciesService.updateStatus(id, dto.status, user);
  }
}

@ApiTags('Agency Portal')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, AgencyScopeGuard)
@RequireAudience('agency')
@Controller('agency')
export class AgencyPortalController {
  constructor(private readonly agenciesService: AgenciesService) {}

  @Get('profile')
  getOwnProfile(@Req() req: { agencyId: string }) {
    return this.agenciesService.findByIdScoped(req.agencyId);
  }
}
