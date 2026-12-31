import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import { AdminMemberEntity } from './entities/admin-member.entity';
import { AdminRoleEntity } from './entities/admin-role.entity';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([AdminRoleEntity, AdminMemberEntity])],
  controllers: [AdminController],
  providers: [AdminService],
  exports: [AdminService],
})
export class AdminModule { }
