import { Body, Controller, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsInt, IsString, Min } from 'class-validator';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { ChatService } from './chat.service';

class StartChatDto {
  @IsString()
  hostId: string;
}

class SettleChatMinDto {
  @IsInt()
  @Min(1)
  minuteIndex: number;
}

@ApiTags('Chat')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post('sessions')
  start(
    @Body() dto: StartChatDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.chatService.startChatSession({
      customerId: user.sub,
      customerName: user.name ?? user.phone ?? 'Customer',
      hostId: dto.hostId,
    });
  }

  @Post('sessions/:id/host-reply')
  hostReplied(@Param('id') id: string) {
    return this.chatService.markHostReplied(id);
  }

  @Post('sessions/:id/settle-minute')
  settleMinute(@Param('id') id: string, @Body() dto: SettleChatMinDto) {
    return this.chatService.settleChatMinute(id, dto.minuteIndex);
  }
}
