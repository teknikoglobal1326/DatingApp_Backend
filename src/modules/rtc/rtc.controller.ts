import { Body, Controller, Headers, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsString } from 'class-validator';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { AgoraService } from './agora.service';

class IssueTokenDto {
  @IsString()
  callId: string;
}

@ApiTags('RTC (Agora)')
@Controller('rtc')
export class RtcController {
  constructor(private readonly agoraService: AgoraService) {}

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('token')
  issueToken(
    @Body() dto: IssueTokenDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.agoraService.issueRtcToken(dto.callId, user.sub);
  }

  @Post('webhooks/agora')
  agoraWebhook(
    @Headers('agora-signature') signature: string | undefined,
    @Body() body: Record<string, unknown>,
  ) {
    return this.agoraService.handleAgoraWebhook(
      JSON.stringify(body),
      signature,
      body as Parameters<AgoraService['handleAgoraWebhook']>[2],
    );
  }
}
