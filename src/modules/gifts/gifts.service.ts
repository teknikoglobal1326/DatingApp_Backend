import { Injectable, NotFoundException, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { BillingService } from '../billing/billing.service';
import { HostEntity } from '../hosts/entities/host.entity';
import { GiftCategory, VirtualGiftEntity } from './entities/virtual-gift.entity';

@Injectable()
export class GiftsService implements OnModuleInit {
  constructor(
    @InjectRepository(VirtualGiftEntity)
    private readonly giftRepo: Repository<VirtualGiftEntity>,
    @InjectRepository(HostEntity)
    private readonly hostRepo: Repository<HostEntity>,
    private readonly billingService: BillingService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  async onModuleInit() {
    if ((await this.giftRepo.count()) === 0) {
      await this.giftRepo.save([
        { name: 'Neon Rose', category: 'Classic', coins: '25', animationType: 'Lottie', active: true },
        { name: 'Love Clover', category: 'Lucky', coins: '100', animationType: 'Lottie', active: true },
        { name: 'Diamond Crown', category: 'Luxury', coins: '500', animationType: 'SVGA', active: true },
        { name: 'Galaxy Yacht', category: 'VIP', coins: '2500', animationType: 'MP4', active: true },
      ]);
    }
  }

  list(category?: string, search?: string) {
    const qb = this.giftRepo.createQueryBuilder('g').orderBy('g.coins', 'ASC');
    if (category && category !== 'All') {
      qb.andWhere('g.category = :category', { category });
    }
    if (search) {
      qb.andWhere('g.name LIKE :q', { q: `%${search}%` });
    }
    return qb.getMany();
  }

  async create(
    dto: { name: string; category: GiftCategory; coins: string; animationType: 'Lottie' | 'SVGA' | 'MP4' },
    actor: AuthenticatedUser,
  ) {
    const saved = await this.giftRepo.save(this.giftRepo.create(dto));
    await this.auditLogs.log({
      actorId: actor.sub,
      actorName: actor.name ?? actor.email ?? 'Admin',
      actorRole: actor.roleName ?? 'Admin',
      module: 'Virtual Gifts',
      action: 'CREATED_GIFT',
      target: saved.name,
      details: `Category: ${saved.category}, Price: ${saved.coins} coins`,
    });
    return saved;
  }

  async remove(id: string, reason: string, actor: AuthenticatedUser) {
    const gift = await this.giftRepo.findOne({ where: { id } });
    if (!gift) throw new NotFoundException('Gift not found');
    await this.giftRepo.softDelete(id);
    await this.auditLogs.log({
      kind: 'Deletion',
      actorId: actor.sub,
      actorName: actor.name ?? actor.email ?? 'Admin',
      actorRole: actor.roleName ?? 'Admin',
      module: 'Virtual Gifts',
      action: 'DELETED_GIFT',
      target: `${gift.name} (${gift.category})`,
      details: `Reason: ${reason}`,
      severity: 'High',
    });
    return { deleted: true };
  }

  async sendGift(params: {
    customerId: string;
    customerName: string;
    hostId: string;
    giftId: string;
    idempotencyKey: string;
  }) {
    const gift = await this.giftRepo.findOne({ where: { id: params.giftId, active: true } });
    if (!gift) throw new NotFoundException('Gift not found');
    const host = await this.hostRepo.findOne({ where: { id: params.hostId } });
    if (!host) throw new NotFoundException('Host not found');

    const totalCoins = BigInt(gift.coins);
    const hostShare = (totalCoins * 50n) / 100n;

    return this.billingService.settleServiceCharge({
      serviceType: 'Virtual Gift',
      customerId: params.customerId,
      customerName: params.customerName,
      hostId: host.id,
      hostName: host.name,
      hostLevel: host.level,
      slabOrItem: `${gift.name} (${gift.category})`,
      userPaidCoins: totalCoins,
      hostCreditedCoins: hostShare,
      referenceId: gift.id,
      idempotencyKey: params.idempotencyKey,
    });
  }
}
