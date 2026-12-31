import {
  ConflictException,
  Injectable,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { hashPassword } from '../../common/utils/password';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AdminMemberEntity } from './entities/admin-member.entity';
import { AdminRoleEntity } from './entities/admin-role.entity';

@Injectable()
export class AdminService implements OnModuleInit {
  constructor(
    @InjectRepository(AdminRoleEntity)
    private readonly roleRepo: Repository<AdminRoleEntity>,
    @InjectRepository(AdminMemberEntity)
    private readonly memberRepo: Repository<AdminMemberEntity>,
    private readonly auditLogs: AuditLogsService,
  ) {}

  async onModuleInit() {
    let superRole = await this.roleRepo.findOne({
      where: { name: 'Super Admin' },
    });
    if (!superRole) {
      superRole = await this.roleRepo.save(
        this.roleRepo.create({
          name: 'Super Admin',
          description: 'Full unrestricted access across all modules',
          permissions: ['*'],
        }),
      );
    }

    const existingRoot = await this.memberRepo.findOne({
      where: { email: 'admin@lovevibe.app' },
    });
    if (!existingRoot) {
      await this.memberRepo.save(
        this.memberRepo.create({
          name: 'Root Super Admin',
          email: 'admin@lovevibe.app',
          passwordHash: await hashPassword('Admin@123'),
          roleId: superRole.id,
          active: true,
        }),
      );
    }
  }

  findByEmail(email: string) {
    return this.memberRepo.findOne({ where: { email } });
  }

  findById(id: string) {
    return this.memberRepo.findOne({ where: { id } });
  }

  listRoles() {
    return this.roleRepo.find({ order: { createdAt: 'ASC' } });
  }

  async saveRole(
    dto: { id?: string; name: string; description?: string; permissions: string[] },
    actor: AuthenticatedUser,
  ) {
    const role = dto.id
      ? await this.roleRepo.findOne({ where: { id: dto.id } })
      : null;

    const saved = await this.roleRepo.save(
      this.roleRepo.create({
        ...(role ?? {}),
        name: dto.name,
        description: dto.description ?? '',
        permissions: dto.permissions,
      }),
    );

    await this.auditLogs.log({
      actorId: actor.sub,
      actorName: actor.name ?? actor.email ?? 'Admin',
      actorRole: actor.roleName ?? 'Admin',
      module: 'Roles & Members',
      action: role ? 'UPDATED_ROLE' : 'CREATED_ROLE',
      target: saved.name,
      details: `Permissions count: ${saved.permissions.length}`,
      severity: 'Warning',
    });

    return saved;
  }

  listMembers() {
    return this.memberRepo.find({
      select: ['id', 'name', 'email', 'roleId', 'active', 'lastLoginAt', 'createdAt'],
      relations: ['role'],
      order: { createdAt: 'ASC' },
    });
  }

  async createMember(
    dto: { name: string; email: string; password: string; roleId: string },
    actor: AuthenticatedUser,
  ) {
    const exists = await this.memberRepo.findOne({ where: { email: dto.email } });
    if (exists) {
      throw new ConflictException('Admin email already exists');
    }

    const saved = await this.memberRepo.save(
      this.memberRepo.create({
        name: dto.name,
        email: dto.email,
        passwordHash: await hashPassword(dto.password),
        roleId: dto.roleId,
        active: true,
      }),
    );

    await this.auditLogs.log({
      actorId: actor.sub,
      actorName: actor.name ?? actor.email ?? 'Admin',
      actorRole: actor.roleName ?? 'Admin',
      module: 'Roles & Members',
      action: 'ADDED_MEMBER',
      target: saved.name,
      details: `Email: ${saved.email}`,
    });

    return {
      id: saved.id,
      name: saved.name,
      email: saved.email,
      roleId: saved.roleId,
      active: saved.active,
    };
  }

  async deleteMember(id: string, reason: string, actor: AuthenticatedUser) {
    const member = await this.memberRepo.findOne({ where: { id } });
    if (!member) {
      throw new NotFoundException('Admin member not found');
    }

    await this.memberRepo.softDelete(id);

    await this.auditLogs.log({
      kind: 'Deletion',
      actorId: actor.sub,
      actorName: actor.name ?? actor.email ?? 'Admin',
      actorRole: actor.roleName ?? 'Admin',
      module: 'Roles & Members',
      action: 'DELETED_MEMBER',
      target: `${member.name} (${member.email})`,
      details: `Reason: ${reason}`,
      severity: 'High',
    });

    return { deleted: true };
  }
}
