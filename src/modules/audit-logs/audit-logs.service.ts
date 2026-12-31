import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  AuditKind,
  AuditLogEntity,
  AuditSeverity,
} from './entities/audit-log.entity';

export interface CreateAuditLogInput {
  kind?: AuditKind;
  actorId?: string | null;
  actorName: string;
  actorRole: string;
  module: string;
  action: string;
  target: string;
  details: string;
  severity?: AuditSeverity;
  ipAddress?: string | null;
}

@Injectable()
export class AuditLogsService {
  constructor(
    @InjectRepository(AuditLogEntity)
    private readonly repo: Repository<AuditLogEntity>,
  ) {}

  async log(input: CreateAuditLogInput): Promise<AuditLogEntity> {
    const entry = this.repo.create({
      kind: input.kind ?? 'Audit',
      actorId: input.actorId ?? null,
      actorName: input.actorName,
      actorRole: input.actorRole,
      module: input.module,
      action: input.action,
      target: input.target,
      details: input.details,
      severity: input.severity ?? 'Info',
      ipAddress: input.ipAddress ?? null,
    });
    return this.repo.save(entry);
  }

  async findAll(params: { kind?: string; search?: string; limit?: number }) {
    const qb = this.repo
      .createQueryBuilder('log')
      .orderBy('log.createdAt', 'DESC')
      .take(params.limit ?? 100);

    if (params.kind && params.kind !== 'all') {
      qb.andWhere('log.kind = :kind', { kind: params.kind });
    }
    if (params.search) {
      qb.andWhere(
        '(log.actorName LIKE :q OR log.module LIKE :q OR log.action LIKE :q OR log.target LIKE :q)',
        { q: `%${params.search}%` },
      );
    }

    return qb.getMany();
  }
}
