import { Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RequireAudience } from '../../common/decorators/auth.decorators';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { DiscoveryService } from './discovery.service';

@ApiTags('Discovery')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@RequireAudience('customer')
@Controller('discovery')
export class DiscoveryController {
  constructor(private readonly discoveryService: DiscoveryService) {}

  @Get('hosts')
  feed(
    @Query('search') search?: string,
    @Query('onlineOnly') onlineOnly?: string,
    @Query('limit') limit?: string,
  ) {
    return this.discoveryService.getFeed({
      search,
      onlineOnly: onlineOnly === 'true',
      limit: limit ? parseInt(limit, 10) : 20,
    });
  }

  @Get('deck')
  deck(@CurrentUser() user: AuthenticatedUser) {
    return this.discoveryService.getSwipeDeck(user.sub);
  }

  @Post('hosts/:id/follow')
  follow(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.discoveryService.followHost(user.sub, id);
  }

  @Post('hosts/:id/skip')
  skip(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.discoveryService.skipHost(user.sub, id);
  }

  @Post('rewind')
  rewind(@CurrentUser() user: AuthenticatedUser) {
    return this.discoveryService.rewindLastSkip(user.sub);
  }
}
