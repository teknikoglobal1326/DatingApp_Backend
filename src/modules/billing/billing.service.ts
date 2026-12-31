import { BadRequestException, Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { TransactionManager } from '../../database/transaction-manager';
import { LedgerEntryEntity } from '../wallet/entities/ledger-entry.entity';
import {
  ServiceTransactionEntity,
  ServiceTxType,
} from '../wallet/entities/service-transaction.entity';
import { WalletTransactionEntity } from '../wallet/entities/wallet-transaction.entity';
import { WalletEntity } from '../wallet/entities/wallet.entity';

export interface SettleServiceChargeInput {
  serviceType: ServiceTxType;
  customerId: string;
  customerName: string;
  hostId: string;
  hostName: string;
  hostLevel: number;
  slabOrItem: string;
  userPaidCoins: bigint;
  hostCreditedCoins: bigint;
  referenceId: string;
  idempotencyKey: string;
  releaseFromHold?: boolean;
}

@Injectable()
export class BillingService {
  constructor(private readonly txManager: TransactionManager) {}

  async reserveCoins(customerId: string, coins: bigint): Promise<void> {
    if (coins <= 0n) return;
    await this.txManager.run(async (manager) => {
      const walletRepo = manager.getRepository(WalletEntity);
      let wallet = await this.txManager.lockForUpdate(manager, WalletEntity, {
        ownerType: 'customer',
        ownerId: customerId,
      });
      if (!wallet) {
        wallet = await walletRepo.save(
          walletRepo.create({
            ownerType: 'customer',
            ownerId: customerId,
            balanceCoins: '0',
            heldCoins: '0',
          }),
        );
      }

      const available = BigInt(wallet.balanceCoins) - BigInt(wallet.heldCoins);
      if (available < coins) {
        throw new BadRequestException('Insufficient available coins');
      }
      wallet.heldCoins = (BigInt(wallet.heldCoins) + coins).toString();
      await walletRepo.save(wallet);
    });
  }

  async releaseHold(customerId: string, coins: bigint): Promise<void> {
    if (coins <= 0n) return;
    await this.txManager.run(async (manager) => {
      const walletRepo = manager.getRepository(WalletEntity);
      const wallet = await this.txManager.lockForUpdate(manager, WalletEntity, {
        ownerType: 'customer',
        ownerId: customerId,
      });
      if (!wallet) return;
      const currentHeld = BigInt(wallet.heldCoins);
      wallet.heldCoins = (currentHeld > coins ? currentHeld - coins : 0n).toString();
      await walletRepo.save(wallet);
    });
  }

  async settleServiceCharge(input: SettleServiceChargeInput) {
    return this.txManager.run(async (manager) => {
      const serviceTxRepo = manager.getRepository(ServiceTransactionEntity);
      const existing = await serviceTxRepo.findOne({
        where: { idempotencyKey: input.idempotencyKey },
      });
      if (existing) {
        return existing;
      }

      const walletRepo = manager.getRepository(WalletEntity);
      const ledgerRepo = manager.getRepository(LedgerEntryEntity);

      // Lock ONLY customer wallet (payer) to avoid hot-row contention
      const customerWallet = await this.txManager.lockForUpdate(
        manager,
        WalletEntity,
        { ownerType: 'customer', ownerId: input.customerId },
      );
      if (!customerWallet) {
        throw new BadRequestException('Customer wallet not found');
      }

      const balance = BigInt(customerWallet.balanceCoins);
      const held = BigInt(customerWallet.heldCoins);
      const available = input.releaseFromHold ? balance : balance - held;

      if (available < input.userPaidCoins) {
        throw new BadRequestException('Insufficient coins for service charge');
      }

      customerWallet.balanceCoins = (balance - input.userPaidCoins).toString();
      if (input.releaseFromHold) {
        customerWallet.heldCoins = (
          held > input.userPaidCoins ? held - input.userPaidCoins : 0n
        ).toString();
      }
      await walletRepo.save(customerWallet);

      // Ensure host & platform wallets exist (credit via ledger + non-blocking balance update)
      let hostWallet = await walletRepo.findOne({
        where: { ownerType: 'host', ownerId: input.hostId },
      });
      if (!hostWallet) {
        hostWallet = await walletRepo.save(
          walletRepo.create({
            ownerType: 'host',
            ownerId: input.hostId,
            balanceCoins: '0',
            heldCoins: '0',
          }),
        );
      }
      hostWallet.balanceCoins = (
        BigInt(hostWallet.balanceCoins) + input.hostCreditedCoins
      ).toString();
      await walletRepo.save(hostWallet);

      let platformWallet = await walletRepo.findOne({
        where: { ownerType: 'platform', ownerId: 'platform' },
      });
      if (!platformWallet) {
        platformWallet = await walletRepo.save(
          walletRepo.create({
            ownerType: 'platform',
            ownerId: 'platform',
            balanceCoins: '0',
            heldCoins: '0',
          }),
        );
      }

      const adminComm = input.userPaidCoins - input.hostCreditedCoins;
      const txGroupId = randomUUID();

      await ledgerRepo.save([
        ledgerRepo.create({
          txGroupId,
          walletId: customerWallet.id,
          entryType: 'debit',
          amountCoins: input.userPaidCoins.toString(),
          referenceId: input.referenceId,
          idempotencyKey: `${input.idempotencyKey}:debit`,
        }),
        ledgerRepo.create({
          txGroupId,
          walletId: hostWallet.id,
          entryType: 'credit',
          amountCoins: input.hostCreditedCoins.toString(),
          referenceId: input.referenceId,
          idempotencyKey: `${input.idempotencyKey}:host`,
        }),
        ledgerRepo.create({
          txGroupId,
          walletId: platformWallet.id,
          entryType: 'credit',
          amountCoins: adminComm.toString(),
          referenceId: input.referenceId,
          idempotencyKey: `${input.idempotencyKey}:platform`,
        }),
      ]);

      return serviceTxRepo.save(
        serviceTxRepo.create({
          serviceType: input.serviceType,
          customerId: input.customerId,
          customerName: input.customerName,
          hostId: input.hostId,
          hostName: input.hostName,
          hostLevel: input.hostLevel,
          slabOrItem: input.slabOrItem,
          userPaidCoins: input.userPaidCoins.toString(),
          hostCreditedCoins: input.hostCreditedCoins.toString(),
          adminCommissionCoins: adminComm.toString(),
          idempotencyKey: input.idempotencyKey,
        }),
      );
    });
  }

  async creditWalletBonus(params: {
    userType: 'Customer' | 'Host';
    actorId: string;
    actorName: string;
    coins: bigint;
    ref: string;
    type: 'level_bonus' | 'admin_adjustment' | 'coin_recharge';
  }) {
    return this.txManager.run(async (manager) => {
      const walletRepo = manager.getRepository(WalletEntity);
      const ownerType = params.userType === 'Host' ? 'host' : 'customer';
      let wallet = await this.txManager.lockForUpdate(manager, WalletEntity, {
        ownerType,
        ownerId: params.actorId,
      });
      if (!wallet) {
        wallet = await walletRepo.save(
          walletRepo.create({
            ownerType,
            ownerId: params.actorId,
            balanceCoins: '0',
            heldCoins: '0',
          }),
        );
      }
      wallet.balanceCoins = (BigInt(wallet.balanceCoins) + params.coins).toString();
      await walletRepo.save(wallet);

      const wtRepo = manager.getRepository(WalletTransactionEntity);
      return wtRepo.save(
        wtRepo.create({
          userType: params.userType,
          actorId: params.actorId,
          actorName: params.actorName,
          type: params.type,
          coins: params.coins.toString(),
          amountInrPaise: null,
          gatewayOrRef: params.ref,
          status: 'Success',
        }),
      );
    });
  }
}
