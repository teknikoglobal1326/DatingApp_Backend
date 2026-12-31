import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LedgerEntryEntity } from './entities/ledger-entry.entity';
import { ServiceTransactionEntity } from './entities/service-transaction.entity';
import { WalletTransactionEntity } from './entities/wallet-transaction.entity';
import { WalletEntity } from './entities/wallet.entity';
import { WalletController } from './wallet.controller';
import { WalletService } from './wallet.service';

@Global()
@Module({
  imports: [
    TypeOrmModule.forFeature([
      WalletEntity,
      LedgerEntryEntity,
      WalletTransactionEntity,
      ServiceTransactionEntity,
    ]),
  ],
  controllers: [WalletController],
  providers: [WalletService],
  exports: [TypeOrmModule, WalletService],
})
export class WalletModule { }
