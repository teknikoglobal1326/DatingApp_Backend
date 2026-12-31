import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { TransactionManager } from '../../database/transaction-manager';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { CommissionService } from '../commission/commission.service';
import { WalletTransactionEntity } from '../wallet/entities/wallet-transaction.entity';
import { WalletEntity } from '../wallet/entities/wallet.entity';
import { WithdrawalRequestEntity } from './entities/withdrawal-request.entity';

@Injectable()
export class WithdrawalsService {
  constructor(
    @InjectRepository(WithdrawalRequestEntity)
    private readonly repo: Repository<WithdrawalRequestEntity>,
    private readonly txManager: TransactionManager,
    private readonly commissionService: CommissionService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  listAll(params: { status?: string; search?: string }) {
    const qb = this.repo.createQueryBuilder('w').orderBy('w.createdAt', 'DESC');
    if (params.status && params.status !== 'all') {
      qb.andWhere('w.payoutStatus = :status', { status: params.status });
    }
    if (params.search) {
      qb.andWhere('(w.ownerName LIKE :q OR w.payoutMethod LIKE :q)', {
        q: `%${params.search}%`,
      });
    }
    return qb.take(100).getMany();
  }

  async requestWithdrawal(params: {
    ownerType: 'Host' | 'Agency';
    ownerId: string;
    ownerName: string;
    coins: bigint;
    payoutMethod: string;
  }) {
    if (params.coins <= 0n) {
      throw new BadRequestException('Withdrawal coins must be > 0');
    }
    const coinRate = await this.commissionService.getCoinValueInr();
    const amountInrPaise = BigInt(
      Math.round(Number(params.coins) * coinRate * 100),
    ).toString();

    return this.txManager.run(async (manager) => {
      const walletRepo = manager.getRepository(WalletEntity);
      const wallet = await this.txManager.lockForUpdate(manager, WalletEntity, {
        ownerType: params.ownerType === 'Host' ? 'host' : 'agency',
        ownerId: params.ownerId,
      });
      if (!wallet) throw new NotFoundException('Wallet not found');

      const available = BigInt(wallet.balanceCoins) - BigInt(wallet.heldCoins);
      if (available < params.coins) {
        throw new BadRequestException('Insufficient withdrawable coins');
      }

      wallet.heldCoins = (BigInt(wallet.heldCoins) + params.coins).toString();
      await walletRepo.save(wallet);

      const reqRepo = manager.getRepository(WithdrawalRequestEntity);
      return reqRepo.save(
        reqRepo.create({
          ownerType: params.ownerType,
          ownerId: params.ownerId,
          ownerName: params.ownerName,
          coins: params.coins.toString(),
          amountInrPaise,
          payoutMethod: params.payoutMethod,
          kycStatus: 'Submitted',
          payoutStatus: 'Pending',
        }),
      );
    });
  }

  async approveAndPay(id: string, utr: string | undefined, actor: AuthenticatedUser) {
    const saved = await this.txManager.run(async (manager) => {
      const reqRepo = manager.getRepository(WithdrawalRequestEntity);
      const req = await this.txManager.lockForUpdate(
        manager,
        WithdrawalRequestEntity,
        { id },
      );
      if (!req) throw new NotFoundException('Withdrawal request not found');
      if (req.payoutStatus !== 'Pending') {
        throw new BadRequestException('Withdrawal is not pending');
      }

      const walletRepo = manager.getRepository(WalletEntity);
      const wallet = await this.txManager.lockForUpdate(manager, WalletEntity, {
        ownerType: req.ownerType === 'Host' ? 'host' : 'agency',
        ownerId: req.ownerId,
      });
      if (!wallet) throw new NotFoundException('Wallet not found');

      const coins = BigInt(req.coins);
      wallet.balanceCoins = (BigInt(wallet.balanceCoins) - coins).toString();
      wallet.heldCoins = (BigInt(wallet.heldCoins) - coins).toString();
      await walletRepo.save(wallet);

      req.kycStatus = 'Approved';
      req.payoutStatus = 'Paid';
      req.utr = utr || `UTR${Math.floor(10000000 + Math.random() * 89999999)}`;
      const updated = await reqRepo.save(req);

      if (req.ownerType === 'Host') {
        const wtRepo = manager.getRepository(WalletTransactionEntity);
        await wtRepo.save(
          wtRepo.create({
            userType: 'Host',
            actorId: req.ownerId,
            actorName: req.ownerName,
            type: 'withdrawal',
            coins: (-coins).toString(),
            amountInrPaise: req.amountInrPaise,
            gatewayOrRef: `Payout ${req.utr}`,
            status: 'Success',
          }),
        );
      }

      return updated;
    });

    await this.auditLogs.log({
      actorId: actor.sub,
      actorName: actor.name ?? actor.email ?? 'Admin',
      actorRole: actor.roleName ?? 'Admin',
      module: 'Withdrawals & KYC',
      action: 'APPROVED_PAYOUT',
      target: `${saved.ownerName} (${saved.coins} coins)`,
      details: `KYC approved & paid via UTR ${saved.utr}`,
    });

    return saved;
  }

  async reject(id: string, reason: string, actor: AuthenticatedUser) {
    const saved = await this.txManager.run(async (manager) => {
      const reqRepo = manager.getRepository(WithdrawalRequestEntity);
      const req = await this.txManager.lockForUpdate(
        manager,
        WithdrawalRequestEntity,
        { id },
      );
      if (!req) throw new NotFoundException('Withdrawal request not found');
      if (req.payoutStatus !== 'Pending') {
        throw new BadRequestException('Withdrawal is not pending');
      }

      const walletRepo = manager.getRepository(WalletEntity);
      const wallet = await this.txManager.lockForUpdate(manager, WalletEntity, {
        ownerType: req.ownerType === 'Host' ? 'host' : 'agency',
        ownerId: req.ownerId,
      });
      if (wallet) {
        const coins = BigInt(req.coins);
        const held = BigInt(wallet.heldCoins);
        wallet.heldCoins = (held > coins ? held - coins : 0n).toString();
        await walletRepo.save(wallet);
      }

      req.kycStatus = 'Rejected';
      req.payoutStatus = 'Rejected';
      req.rejectionReason = reason;
      return reqRepo.save(req);
    });

    await this.auditLogs.log({
      actorId: actor.sub,
      actorName: actor.name ?? actor.email ?? 'Admin',
      actorRole: actor.roleName ?? 'Admin',
      module: 'Withdrawals & KYC',
      action: 'REJECTED_PAYOUT',
      target: saved.ownerName,
      details: `Reason: ${reason}`,
      severity: 'Warning',
    });

    return saved;
  }
}
