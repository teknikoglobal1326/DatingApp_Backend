import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { CustomerEntity, CustomerStatus } from './entities/customer.entity';

@Injectable()
export class CustomersService {
  constructor(
    @InjectRepository(CustomerEntity)
    private readonly repo: Repository<CustomerEntity>,
    private readonly auditLogs: AuditLogsService,
  ) {}

  findAll(params: { search?: string; status?: string }) {
    const qb = this.repo.createQueryBuilder('c').orderBy('c.createdAt', 'DESC');
    if (params.status && params.status !== 'all') {
      qb.andWhere('c.status = :status', { status: params.status });
    }
    if (params.search) {
      qb.andWhere('(c.name LIKE :q OR c.phone LIKE :q OR c.city LIKE :q)', {
        q: `%${params.search}%`,
      });
    }
    return qb.getMany();
  }

  async findById(id: string) {
    const c = await this.repo.findOne({ where: { id } });
    if (!c) throw new NotFoundException('Customer not found');
    return c;
  }

  async updateStatus(
    id: string,
    status: CustomerStatus,
    actor: AuthenticatedUser,
  ) {
    const customer = await this.findById(id);
    customer.status = status;
    const saved = await this.repo.save(customer);

    await this.auditLogs.log({
      actorId: actor.sub,
      actorName: actor.name ?? actor.email ?? 'Admin',
      actorRole: actor.roleName ?? 'Admin',
      module: 'Customers',
      action: `SET_STATUS_${status.toUpperCase()}`,
      target: customer.name,
      details: `Updated customer ${id} status to ${status}`,
      severity: 'Warning',
    });

    return saved;
  }
}
