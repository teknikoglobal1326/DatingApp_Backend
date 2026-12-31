import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsIn, IsInt, IsNumber, IsString, Min } from 'class-validator';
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
import { CommissionService } from './commission.service';

class AddSlabDto {
  @IsInt()
  @Min(1)
  level: number;

  @IsIn(['video', 'chat'])
  serviceType: 'video' | 'chat';

  @IsString()
  durationLabel: string;

  @IsString()
  userPriceCoins: string;

  @IsString()
  hostEarningCoins: string;
}

class UpdateCoinRateDto {
  @IsNumber()
  @Min(0.01)
  coinValueInr: number;
}

class DeleteSlabDto {
  @IsString()
  reason: string;
}

@ApiTags('Admin Commission & Tiers')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@RequireAudience('admin')
@Controller('admin/commission')
export class CommissionController {
  constructor(private readonly commissionService: CommissionService) {}

  @Get('levels')
  @RequirePermissions('commission:view')
  listLevels() {
    return this.commissionService.listLevelsWithSlabs();
  }

  @Post('slabs')
  @RequirePermissions('commission:edit')
  addSlab(@Body() dto: AddSlabDto, @CurrentUser() user: AuthenticatedUser) {
    return this.commissionService.addSlab(dto, user);
  }

  @Delete('slabs/:id')
  @RequirePermissions('commission:delete')
  deleteSlab(
    @Param('id') id: string,
    @Body() dto: DeleteSlabDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.commissionService.deleteSlab(id, dto.reason, user);
  }

  @Get('tiers')
  @RequirePermissions('commission:view')
  listTiers() {
    return this.commissionService.listWalletTiers();
  }

  @Get('coin-rate')
  @RequirePermissions('settings:view')
  async getCoinRate() {
    return { coinValueInr: await this.commissionService.getCoinValueInr() };
  }

  @Patch('coin-rate')
  @RequirePermissions('settings:edit')
  setCoinRate(
    @Body() dto: UpdateCoinRateDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.commissionService.setCoinValueInr(dto.coinValueInr, user);
  }
}
