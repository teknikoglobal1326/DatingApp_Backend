import { Body, Controller, Get, Param, Patch, Query, UseGuards } from '@nestjs/common';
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
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { CustomersService } from './customers.service';
import { CustomerStatus } from './entities/customer.entity';

class UpdateCustomerStatusDto {
  @IsIn(['active', 'suspended', 'blocked'])
  status: CustomerStatus;
}

@ApiTags('Admin Customers')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@RequireAudience('admin')
@Controller('admin/customers')
export class CustomersController {
  constructor(private readonly customersService: CustomersService) {}

  @Get()
  @RequirePermissions('customers:view')
  list(@Query('search') search?: string, @Query('status') status?: string) {
    return this.customersService.findAll({ search, status });
  }

  @Patch(':id/status')
  @RequirePermissions('customers:edit')
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateCustomerStatusDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.customersService.updateStatus(id, dto.status, user);
  }
}
