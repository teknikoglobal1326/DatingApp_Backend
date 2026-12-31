import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { HostApprovalStatus, HostEntity } from './entities/host.entity';

@Injectable()
export class HostsService {
  constructor(
    @InjectRepository(HostEntity)
    private readonly repo: Repository<HostEntity>,
    private readonly auditLogs: AuditLogsService,
  ) {}

  static getUserVisibleImage(host: HostEntity): string {
    return host.adminOverrideImageUrl || host.realImageUrl;
  }

  async findAll(params: {
    search?: string;
    approvalStatus?: string;
    status?: string;
    level?: number;
  }) {
    const qb = this.repo.createQueryBuilder('h').orderBy('h.createdAt', 'DESC');
    if (params.approvalStatus && params.approvalStatus !== 'all') {
      qb.andWhere('h.approvalStatus = :approvalStatus', {
        approvalStatus: params.approvalStatus,
      });
    }
    if (params.status && params.status !== 'all') {
      qb.andWhere('h.status = :status', { status: params.status });
    }
    if (params.level) {
      qb.andWhere('h.level = :level', { level: params.level });
    }
    if (params.search) {
      qb.andWhere('(h.name LIKE :q OR h.phone LIKE :q OR h.city LIKE :q)', {
        q: `%${params.search}%`,
      });
    }
    const hosts = await qb.getMany();
    return hosts.map((h) => ({
      ...h,
      userVisibleImageUrl: HostsService.getUserVisibleImage(h),
    }));
  }

  async findById(id: string) {
    const host = await this.repo.findOne({ where: { id } });
    if (!host) throw new NotFoundException('Host not found');
    return {
      ...host,
      userVisibleImageUrl: HostsService.getUserVisibleImage(host),
    };
  }

  async setApprovalStatus(
    id: string,
    approvalStatus: HostApprovalStatus,
    reason: string | undefined,
    actor: AuthenticatedUser,
  ) {
    const host = await this.repo.findOne({ where: { id } });
    if (!host) throw new NotFoundException('Host not found');

    host.approvalStatus = approvalStatus;
    if (approvalStatus === 'approved') {
      host.status = 'online';
    }
    const saved = await this.repo.save(host);

    await this.auditLogs.log({
      actorId: actor.sub,
      actorName: actor.name ?? actor.email ?? 'Admin',
      actorRole: actor.roleName ?? 'Admin',
      module: 'Host Approvals',
      action:
        approvalStatus === 'approved' ? 'APPROVED_HOST' : 'REJECTED_HOST',
      target: host.name,
      details: reason || `Status changed to ${approvalStatus}`,
      severity: approvalStatus === 'rejected' ? 'Warning' : 'Info',
    });

    return saved;
  }

  async setOverrideImage(
    id: string,
    adminOverrideImageUrl: string | null,
    actor: AuthenticatedUser,
  ) {
    const host = await this.repo.findOne({ where: { id } });
    if (!host) throw new NotFoundException('Host not found');

    host.adminOverrideImageUrl = adminOverrideImageUrl || null;
    const saved = await this.repo.save(host);

    await this.auditLogs.log({
      actorId: actor.sub,
      actorName: actor.name ?? actor.email ?? 'Admin',
      actorRole: actor.roleName ?? 'Admin',
      module: 'Hosts',
      action: adminOverrideImageUrl
        ? 'SET_OVERRIDE_IMAGE'
        : 'CLEARED_OVERRIDE_IMAGE',
      target: host.name,
      details: adminOverrideImageUrl
        ? 'Admin override display image set'
        : 'Reverted to host real uploaded image',
    });

    return {
      ...saved,
      userVisibleImageUrl: HostsService.getUserVisibleImage(saved),
    };
  }
}
