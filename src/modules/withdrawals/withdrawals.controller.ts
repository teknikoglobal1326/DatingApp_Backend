import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';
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
import { WithdrawalsService } from './withdrawals.service';

class RequestWithdrawalDto {
  @IsString()
  coins: string;

  @IsString()
  payoutMethod: string;
}

class ApprovePayoutDto {
  @IsOptional()
  @IsString()
  utr?: string;
}

class RejectPayoutDto {
  @IsString()
  reason: string;
}

@ApiTags('Withdrawals & Payouts')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('withdrawals')
export class WithdrawalsController {
  constructor(private readonly withdrawalsService: WithdrawalsService) {}

  @Post('host/request')
  @RequireAudience('host')
  requestHostPayout(
    @Body() dto: RequestWithdrawalDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.withdrawalsService.requestWithdrawal({
      ownerType: 'Host',
      ownerId: user.sub,
      ownerName: user.name ?? user.phone ?? 'Host',
      coins: BigInt(dto.coins),
      payoutMethod: dto.payoutMethod,
    });
  }

  @Get('admin')
  @RequireAudience('admin')
  @RequirePermissions('withdrawals:view')
  listAdmin(
    @Query('status') status?: string,
    @Query('search') search?: string,
  ) {
    return this.withdrawalsService.listAll({ status, search });
  }

  @Post('admin/:id/approve')
  @RequireAudience('admin')
  @RequirePermissions('withdrawals:approve')
  approve(
    @Param('id') id: string,
    @Body() dto: ApprovePayoutDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.withdrawalsService.approveAndPay(id, dto.utr, user);
  }

  @Post('admin/:id/reject')
  @RequireAudience('admin')
  @RequirePermissions('withdrawals:approve')
  reject(
    @Param('id') id: string,
    @Body() dto: RejectPayoutDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.withdrawalsService.reject(id, dto.reason, user);
  }
}
