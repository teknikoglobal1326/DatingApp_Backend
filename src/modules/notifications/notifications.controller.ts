import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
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
import { NotificationsService } from './notifications.service';

class RegisterTokenDto {
  @IsIn(['android', 'ios', 'web'])
  platform: 'android' | 'ios' | 'web';

  @IsString()
  fcmToken: string;

  @IsOptional()
  @IsString()
  voipToken?: string;
}

class SendPushDto {
  @IsString()
  userId: string;

  @IsString()
  title: string;

  @IsString()
  body: string;
}

@ApiTags('Notifications')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Post('tokens')
  registerToken(
    @Body() dto: RegisterTokenDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.notificationsService.registerToken({
      userId: user.sub,
      ...dto,
    });
  }

  @Get()
  inbox(@CurrentUser() user: AuthenticatedUser) {
    return this.notificationsService.listUserInbox(user.sub);
  }

  @Post('admin/send')
  @RequireAudience('admin')
  @RequirePermissions('reports:view')
  adminSend(@Body() dto: SendPushDto) {
    return this.notificationsService.sendInAppAndPush(dto);
  }
}
