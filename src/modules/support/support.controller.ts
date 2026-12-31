import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { InjectRepository } from '@nestjs/typeorm';
import { IsIn, IsString } from 'class-validator';
import { Repository } from 'typeorm';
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
import { SupportTicketEntity } from './entities/support-ticket.entity';

class CreateTicketDto {
  @IsString()
  subject: string;

  @IsString()
  message: string;

  @IsIn(['low', 'medium', 'high'])
  priority: 'low' | 'medium' | 'high';
}

class ReplyTicketDto {
  @IsString()
  adminReply: string;

  @IsIn(['in_progress', 'resolved'])
  status: 'in_progress' | 'resolved';
}

@ApiTags('Support')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('support/tickets')
export class SupportController {
  constructor(
    @InjectRepository(SupportTicketEntity)
    private readonly repo: Repository<SupportTicketEntity>,
  ) {}

  @Post()
  create(
    @Body() dto: CreateTicketDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.repo.save(
      this.repo.create({ userId: user.sub, ...dto, status: 'open' }),
    );
  }

  @Get('mine')
  myTickets(@CurrentUser() user: AuthenticatedUser) {
    return this.repo.find({
      where: { userId: user.sub },
      order: { createdAt: 'DESC' },
    });
  }

  @Get('admin')
  @RequireAudience('admin')
  @RequirePermissions('reports:view')
  listAdmin() {
    return this.repo.find({ order: { createdAt: 'DESC' }, take: 100 });
  }

  @Patch('admin/:id')
  @RequireAudience('admin')
  @RequirePermissions('reports:edit')
  async reply(@Param('id') id: string, @Body() dto: ReplyTicketDto) {
    await this.repo.update(id, dto);
    return this.repo.findOne({ where: { id } });
  }
}
