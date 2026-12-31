import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  RequireAudience,
  RequirePermissions,
} from '../../common/decorators/auth.decorators';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { WalletService } from './wallet.service';

@ApiTags('Admin Transactions')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@RequireAudience('admin')
@Controller('admin/transactions')
export class WalletController {
  constructor(private readonly walletService: WalletService) {}

  @Get('wallet')
  @RequirePermissions('transactions:view')
  listWallet(
    @Query('userType') userType: 'Customer' | 'Host' = 'Customer',
    @Query('type') type?: string,
    @Query('search') search?: string,
  ) {
    return this.walletService.listWalletTransactions({ userType, type, search });
  }

  @Get('service')
  @RequirePermissions('transactions:view')
  listService(
    @Query('serviceType') serviceType?: string,
    @Query('search') search?: string,
  ) {
    return this.walletService.listServiceTransactions({ serviceType, search });
  }
}
