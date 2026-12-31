import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';
import { Request } from 'express';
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
import { PaymentsService } from './payments.service';

class CreatePackageDto {
  @IsString()
  name: string;

  @IsString()
  coins: string;

  @IsOptional()
  @IsString()
  bonusCoins?: string;

  @IsString()
  priceInrPaise: string;

  @IsOptional()
  @IsString()
  badge?: string;
}

class DeletePackageDto {
  @IsString()
  reason: string;
}

class CreateOrderDto {
  @IsString()
  packageId: string;
}

class VerifyPaymentDto {
  @IsString()
  razorpayOrderId: string;

  @IsString()
  razorpayPaymentId: string;

  @IsString()
  razorpaySignature: string;
}

@ApiTags('Payments & Coin Packages')
@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Get('packages')
  listActivePackages() {
    return this.paymentsService.listPackages(true);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @RequireAudience('customer')
  @Post('orders')
  createOrder(
    @Body() dto: CreateOrderDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.paymentsService.createRazorpayOrder(user, dto.packageId);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @RequireAudience('customer')
  @Post('verify')
  verify(@Body() dto: VerifyPaymentDto) {
    return this.paymentsService.verifyRazorpayPayment(dto);
  }

  @Post('webhooks/razorpay')
  webhook(
    @Headers('x-razorpay-signature') signature: string,
    @Body() payload: Record<string, unknown>,
    @Req() req: Request,
  ) {
    return this.paymentsService.handleRazorpayWebhook(
      JSON.stringify(payload),
      signature,
      payload,
    );
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequireAudience('admin')
  @Get('admin/packages')
  @RequirePermissions('packages:view')
  adminListPackages() {
    return this.paymentsService.listPackages(false);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequireAudience('admin')
  @Post('admin/packages')
  @RequirePermissions('packages:create')
  adminCreatePackage(
    @Body() dto: CreatePackageDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.paymentsService.createPackage(dto, user);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequireAudience('admin')
  @Delete('admin/packages/:id')
  @RequirePermissions('packages:delete')
  adminDeletePackage(
    @Param('id') id: string,
    @Body() dto: DeletePackageDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.paymentsService.deletePackage(id, dto.reason, user);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequireAudience('admin')
  @Get('admin/orders')
  @RequirePermissions('transactions:view')
  adminOrders(@Query('status') status?: string) {
    return this.paymentsService.listOrders(status);
  }
}
