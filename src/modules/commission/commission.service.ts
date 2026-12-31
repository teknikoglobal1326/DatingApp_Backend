import { BadRequestException, Injectable, NotFoundException, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { CommissionSlabEntity } from './entities/commission-slab.entity';
import { HostLevelEntity } from './entities/host-level.entity';
import { PlatformSettingEntity } from './entities/platform-setting.entity';
import { WalletTierEntity } from './entities/wallet-tier.entity';

@Injectable()
export class CommissionService implements OnModuleInit {
  constructor(
    @InjectRepository(HostLevelEntity)
    private readonly levelRepo: Repository<HostLevelEntity>,
    @InjectRepository(CommissionSlabEntity)
    private readonly slabRepo: Repository<CommissionSlabEntity>,
    @InjectRepository(WalletTierEntity)
    private readonly tierRepo: Repository<WalletTierEntity>,
    @InjectRepository(PlatformSettingEntity)
    private readonly settingRepo: Repository<PlatformSettingEntity>,
    private readonly auditLogs: AuditLogsService,
  ) {}

  async onModuleInit() {
    const coinRate = await this.settingRepo.findOne({
      where: { key: 'coin_value_inr' },
    });
    if (!coinRate) {
      await this.settingRepo.save({ key: 'coin_value_inr', value: '1' });
    }

    const levelCount = await this.levelRepo.count();
    if (levelCount === 0) {
      await this.levelRepo.save([
        { level: 1, title: 'Level 1 — Rising Star', requiredCallMinutes: 0, levelUpBonusCoins: '200' },
        { level: 2, title: 'Level 2 — Pro Host', requiredCallMinutes: 1000, levelUpBonusCoins: '500' },
        { level: 3, title: 'Level 3 — VIP Elite', requiredCallMinutes: 3000, levelUpBonusCoins: '1500' },
      ]);
      await this.slabRepo.save([
        { level: 1, serviceType: 'video', durationLabel: '0–2 min', userPriceCoins: '300', hostEarningCoins: '100' },
        { level: 1, serviceType: 'chat', durationLabel: '0–2 min', userPriceCoins: '100', hostEarningCoins: '40' },
      ]);
    }

    const tierCount = await this.tierRepo.count();
    if (tierCount === 0) {
      await this.tierRepo.save([
        { name: 'Bronze', minCoins: '500', bonusCoinsLabel: '500 coins', badgeText: null, color: '#CD7F32' },
        { name: 'Silver', minCoins: '1000', bonusCoinsLabel: '1,000 coins', badgeText: null, color: '#C0C0C0' },
        { name: 'Gold', minCoins: '1500', bonusCoinsLabel: '1,500 coins + 50 extra', badgeText: 'Best Value', color: '#FFB800' },
        { name: 'Diamond', minCoins: '5000', bonusCoinsLabel: '5,000+ coins', badgeText: 'VIP', color: '#00D2FF' },
      ]);
    }
  }

  async getCoinValueInr(): Promise<number> {
    const row = await this.settingRepo.findOne({ where: { key: 'coin_value_inr' } });
    return row ? parseFloat(row.value) : 1;
  }

  async setCoinValueInr(value: number, actor: AuthenticatedUser) {
    if (value <= 0) throw new BadRequestException('Coin value must be > 0');
    await this.settingRepo.save({ key: 'coin_value_inr', value: String(value) });
    await this.auditLogs.log({
      actorId: actor.sub,
      actorName: actor.name ?? actor.email ?? 'Admin',
      actorRole: actor.roleName ?? 'Admin',
      module: 'Settings',
      action: 'UPDATED_COIN_VALUE',
      target: `1 Coin = ₹${value}`,
      details: `Updated dynamic coin value to ₹${value}`,
      severity: 'Warning',
    });
    return { coinValueInr: value };
  }

  async listLevelsWithSlabs() {
    const levels = await this.levelRepo.find({ order: { level: 'ASC' } });
    const slabs = await this.slabRepo.find({ order: { level: 'ASC' } });
    return levels.map((lvl) => ({
      ...lvl,
      videoSlabs: slabs.filter((s) => s.level === lvl.level && s.serviceType === 'video'),
      chatSlabs: slabs.filter((s) => s.level === lvl.level && s.serviceType === 'chat'),
    }));
  }

  async getFirstSlab(level: number, serviceType: 'video' | 'chat') {
    const slab = await this.slabRepo.findOne({
      where: { level, serviceType },
      order: { createdAt: 'ASC' },
    });
    if (slab) return slab;
    return this.slabRepo.findOne({
      where: { level: 1, serviceType },
      order: { createdAt: 'ASC' },
    });
  }

  async addSlab(
    dto: {
      level: number;
      serviceType: 'video' | 'chat';
      durationLabel: string;
      userPriceCoins: string;
      hostEarningCoins: string;
    },
    actor: AuthenticatedUser,
  ) {
    if (BigInt(dto.hostEarningCoins) > BigInt(dto.userPriceCoins)) {
      throw new BadRequestException('Host earning cannot exceed user price');
    }
    const saved = await this.slabRepo.save(this.slabRepo.create(dto));
    await this.auditLogs.log({
      actorId: actor.sub,
      actorName: actor.name ?? actor.email ?? 'Admin',
      actorRole: actor.roleName ?? 'Admin',
      module: 'Commission & Levels',
      action: 'ADDED_SLAB',
      target: `Level ${dto.level} (${dto.serviceType})`,
      details: `${dto.durationLabel}: User ${dto.userPriceCoins}c / Host ${dto.hostEarningCoins}c`,
    });
    return saved;
  }

  async deleteSlab(id: string, reason: string, actor: AuthenticatedUser) {
    const slab = await this.slabRepo.findOne({ where: { id } });
    if (!slab) throw new NotFoundException('Slab not found');
    await this.slabRepo.delete(id);
    await this.auditLogs.log({
      kind: 'Deletion',
      actorId: actor.sub,
      actorName: actor.name ?? actor.email ?? 'Admin',
      actorRole: actor.roleName ?? 'Admin',
      module: 'Commission & Levels',
      action: 'DELETED_SLAB',
      target: `Level ${slab.level} ${slab.serviceType} (${slab.durationLabel})`,
      details: `Reason: ${reason}`,
      severity: 'High',
    });
    return { deleted: true };
  }

  listWalletTiers() {
    return this.tierRepo.find();
  }
}
