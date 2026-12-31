import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ServiceTransactionEntity } from './entities/service-transaction.entity';
import { WalletTransactionEntity } from './entities/wallet-transaction.entity';
import { WalletEntity, WalletOwnerType } from './entities/wallet.entity';

@Injectable()
export class WalletService {
  constructor(
    @InjectRepository(WalletEntity)
    private readonly walletRepo: Repository<WalletEntity>,
    @InjectRepository(WalletTransactionEntity)
    private readonly walletTxRepo: Repository<WalletTransactionEntity>,
    @InjectRepository(ServiceTransactionEntity)
    private readonly serviceTxRepo: Repository<ServiceTransactionEntity>,
  ) {}

  async getOrCreateWallet(ownerType: WalletOwnerType, ownerId: string) {
    let wallet = await this.walletRepo.findOne({ where: { ownerType, ownerId } });
    if (!wallet) {
      wallet = await this.walletRepo.save(
        this.walletRepo.create({
          ownerType,
          ownerId,
          balanceCoins: '0',
          heldCoins: '0',
        }),
      );
    }
    const availableCoins = (
      BigInt(wallet.balanceCoins) - BigInt(wallet.heldCoins)
    ).toString();
    return { ...wallet, availableCoins };
  }

  listWalletTransactions(params: {
    userType: 'Customer' | 'Host';
    type?: string;
    search?: string;
  }) {
    const qb = this.walletTxRepo
      .createQueryBuilder('wt')
      .where('wt.userType = :userType', { userType: params.userType })
      .orderBy('wt.createdAt', 'DESC')
      .take(100);

    if (params.type && params.type !== 'all') {
      qb.andWhere('wt.type = :type', { type: params.type });
    }
    if (params.search) {
      qb.andWhere('(wt.actorName LIKE :q OR wt.gatewayOrRef LIKE :q)', {
        q: `%${params.search}%`,
      });
    }
    return qb.getMany();
  }

  listServiceTransactions(params: {
    serviceType?: string;
    search?: string;
  }) {
    const qb = this.serviceTxRepo
      .createQueryBuilder('st')
      .orderBy('st.createdAt', 'DESC')
      .take(100);

    if (params.serviceType && params.serviceType !== 'all') {
      qb.andWhere('st.serviceType = :serviceType', {
        serviceType: params.serviceType,
      });
    }
    if (params.search) {
      qb.andWhere(
        '(st.customerName LIKE :q OR st.hostName LIKE :q OR st.slabOrItem LIKE :q)',
        { q: `%${params.search}%` },
      );
    }
    return qb.getMany();
  }
}
