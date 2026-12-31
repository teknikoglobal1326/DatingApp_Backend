import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { MoreThan, Repository } from 'typeorm';
import { HostEntity } from '../hosts/entities/host.entity';
import { HostsService } from '../hosts/hosts.service';
import { HostFollowEntity } from './entities/host-follow.entity';
import { HostSkipEntity } from './entities/host-skip.entity';

@Injectable()
export class DiscoveryService {
  constructor(
    @InjectRepository(HostEntity)
    private readonly hostRepo: Repository<HostEntity>,
    @InjectRepository(HostFollowEntity)
    private readonly followRepo: Repository<HostFollowEntity>,
    @InjectRepository(HostSkipEntity)
    private readonly skipRepo: Repository<HostSkipEntity>,
  ) {}

  async getFeed(params: { search?: string; language?: string; onlineOnly?: boolean; limit?: number }) {
    const qb = this.hostRepo
      .createQueryBuilder('h')
      .where('h.approvalStatus = :approved', { approved: 'approved' })
      .orderBy("CASE WHEN h.status = 'online' THEN 0 WHEN h.status = 'in_call' THEN 1 ELSE 2 END", 'ASC')
      .addOrderBy('h.boosted', 'DESC')
      .addOrderBy('h.rating', 'DESC')
      .take(params.limit ?? 20);

    if (params.onlineOnly) {
      qb.andWhere('h.status = :online', { online: 'online' });
    }
    if (params.search) {
      qb.andWhere('(h.name LIKE :q OR h.city LIKE :q)', { q: `%${params.search}%` });
    }

    const rows = await qb.getMany();
    return rows.map((h) => ({
      id: h.id,
      name: h.name,
      city: h.city,
      level: h.level,
      languages: h.languages,
      status: h.status,
      rating: h.rating,
      imageUrl: HostsService.getUserVisibleImage(h),
    }));
  }

  async getSwipeDeck(customerId: string, limit = 10) {
    const follows = await this.followRepo.find({ where: { customerId } });
    const activeSkips = await this.skipRepo.find({
      where: { customerId, cooldownUntil: MoreThan(new Date()) },
    });
    const excludeIds = new Set([
      ...follows.map((f) => f.hostId),
      ...activeSkips.map((s) => s.hostId),
    ]);

    const hosts = await this.getFeed({ limit: 50 });
    return hosts.filter((h) => !excludeIds.has(h.id)).slice(0, limit);
  }

  async followHost(customerId: string, hostId: string) {
    const existing = await this.followRepo.findOne({ where: { customerId, hostId } });
    if (!existing) {
      await this.followRepo.save(this.followRepo.create({ customerId, hostId }));
    }
    return { followed: true };
  }

  async skipHost(customerId: string, hostId: string) {
    const cooldownUntil = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await this.skipRepo.save(
      this.skipRepo.create({ customerId, hostId, cooldownUntil }),
    );
    return { skipped: true, cooldownUntil };
  }

  async rewindLastSkip(customerId: string) {
    const last = await this.skipRepo.findOne({
      where: { customerId },
      order: { createdAt: 'DESC' },
    });
    if (last) {
      await this.skipRepo.delete(last.id);
      return { rewoundHostId: last.hostId };
    }
    return { rewoundHostId: null };
  }
}
