import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsIn, IsString } from 'class-validator';
import { randomUUID } from 'crypto';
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
import { GiftCategory } from './entities/virtual-gift.entity';
import { GiftsService } from './gifts.service';

class CreateGiftDto {
  @IsString()
  name: string;

  @IsIn(['Classic', 'Luxury', 'Lucky', 'VIP'])
  category: GiftCategory;

  @IsString()
  coins: string;

  @IsIn(['Lottie', 'SVGA', 'MP4'])
  animationType: 'Lottie' | 'SVGA' | 'MP4';
}

class DeleteGiftDto {
  @IsString()
  reason: string;
}

class SendGiftDto {
  @IsString()
  hostId: string;

  @IsString()
  giftId: string;
}

@ApiTags('Gifts')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('gifts')
export class GiftsController {
  constructor(private readonly giftsService: GiftsService) {}

  @Get()
  list(@Query('category') category?: string, @Query('search') search?: string) {
    return this.giftsService.list(category, search);
  }

  @Post('admin')
  @RequireAudience('admin')
  @RequirePermissions('gifts:create')
  create(@Body() dto: CreateGiftDto, @CurrentUser() user: AuthenticatedUser) {
    return this.giftsService.create(dto, user);
  }

  @Delete('admin/:id')
  @RequireAudience('admin')
  @RequirePermissions('gifts:delete')
  remove(
    @Param('id') id: string,
    @Body() dto: DeleteGiftDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.giftsService.remove(id, dto.reason, user);
  }

  @Post('send')
  @RequireAudience('customer')
  send(
    @Body() dto: SendGiftDto,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.giftsService.sendGift({
      customerId: user.sub,
      customerName: user.name ?? user.phone ?? 'Customer',
      hostId: dto.hostId,
      giftId: dto.giftId,
      idempotencyKey: idempotencyKey || randomUUID(),
    });
  }
}
