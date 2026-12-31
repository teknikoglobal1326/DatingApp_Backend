import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AgencyEntity, AgencyStatus } from './entities/agency.entity';

@Injectable()
export class AgenciesService {
  constructor(
    @InjectRepository(AgencyEntity)
    private readonly repo: Repository<AgencyEntity>,
    private readonly auditLogs: AuditLogsService,
  ) {}

  findAll(params: { search?: string; status?: string }) {
    const qb = this.repo.createQueryBuilder('a').orderBy('a.createdAt', 'DESC');
    if (params.status && params.status !== 'all') {
      qb.andWhere('a.status = :status', { status: params.status });
    }
    if (params.search) {
      qb.andWhere('(a.name LIKE :q OR a.code LIKE :q OR a.ownerName LIKE :q)', {
        q: `%${params.search}%`,
      });
    }
    return qb.getMany();
  }

  async findByIdScoped(agencyId: string) {
    const agency = await this.repo.findOne({ where: { id: agencyId } });
    if (!agency) throw new NotFoundException('Agency not found');
    return agency;
  }

  async updateStatus(
    id: string,
    status: AgencyStatus,
    actor: AuthenticatedUser,
  ) {
    const agency = await this.findByIdScoped(id);
    agency.status = status;
    const saved = await this.repo.save(agency);

    await this.auditLogs.log({
      actorId: actor.sub,
      actorName: actor.name ?? actor.email ?? 'Admin',
      actorRole: actor.roleName ?? 'Admin',
      module: 'Agencies',
      action: `SET_STATUS_${status.toUpperCase()}`,
      target: `${agency.name} (${agency.code})`,
      details: `Updated agency status to ${status}`,
      severity: 'Warning',
    });

    return saved;
  }
}
