import { Body, Controller, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsIn, IsInt, IsString, Min } from 'class-validator';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CallsService } from './calls.service';

class InitiateCallDto {
  @IsString()
  hostId: string;
}

class JoinMediaDto {
  @IsIn(['customer', 'host'])
  party: 'customer' | 'host';
}

class SettleMinuteDto {
  @IsInt()
  @Min(1)
  minuteIndex: number;
}

class EndCallDto {
  @IsString()
  reason: string;
}

@ApiTags('Calls')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('calls')
export class CallsController {
  constructor(private readonly callsService: CallsService) {}

  @Post()
  initiate(
    @Body() dto: InitiateCallDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.callsService.initiateCall({
      customerId: user.sub,
      customerName: user.name ?? user.phone ?? 'Customer',
      hostId: dto.hostId,
    });
  }

  @Post(':id/accept')
  accept(@Param('id') id: string) {
    return this.callsService.acceptCall(id);
  }

  @Post(':id/joined')
  joined(@Param('id') id: string, @Body() dto: JoinMediaDto) {
    return this.callsService.markMediaJoined(id, dto.party);
  }

  @Post(':id/heartbeat')
  heartbeat(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.callsService.heartbeat(id, user.sub);
  }

  @Post(':id/settle-minute')
  settleMinute(@Param('id') id: string, @Body() dto: SettleMinuteDto) {
    return this.callsService.settleMinute(id, dto.minuteIndex);
  }

  @Post(':id/end')
  end(@Param('id') id: string, @Body() dto: EndCallDto) {
    return this.callsService.endCall(id, dto.reason);
  }
}
