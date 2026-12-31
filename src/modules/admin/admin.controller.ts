import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsArray, IsEmail, IsOptional, IsString, MinLength } from 'class-validator';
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
import { AdminService } from './admin.service';

class SaveRoleDto {
  @IsOptional()
  @IsString()
  id?: string;

  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsArray()
  @IsString({ each: true })
  permissions: string[];
}

class CreateMemberDto {
  @IsString()
  name: string;

  @IsEmail()
  email: string;

  @IsString()
  @MinLength(6)
  password: string;

  @IsString()
  roleId: string;
}

class DeleteWithReasonDto {
  @IsString()
  reason: string;
}

@ApiTags('Admin RBAC')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@RequireAudience('admin')
@Controller('admin/rbac')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('roles')
  @RequirePermissions('roles:view')
  listRoles() {
    return this.adminService.listRoles();
  }

  @Post('roles')
  @RequirePermissions('roles:edit')
  saveRole(@Body() dto: SaveRoleDto, @CurrentUser() user: AuthenticatedUser) {
    return this.adminService.saveRole(dto, user);
  }

  @Get('members')
  @RequirePermissions('roles:view')
  listMembers() {
    return this.adminService.listMembers();
  }

  @Post('members')
  @RequirePermissions('roles:create')
  createMember(
    @Body() dto: CreateMemberDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.adminService.createMember(dto, user);
  }

  @Delete('members/:id')
  @RequirePermissions('roles:delete')
  deleteMember(
    @Param('id') id: string,
    @Body() dto: DeleteWithReasonDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.adminService.deleteMember(id, dto.reason, user);
  }
}
