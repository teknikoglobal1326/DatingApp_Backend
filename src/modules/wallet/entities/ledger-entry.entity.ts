import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('ledger_entries')
@Index(['txGroupId'])
@Index(['walletId', 'createdAt'])
export class LedgerEntryEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 64 })
  txGroupId: string;

  @Column({ type: 'uuid' })
  walletId: string;

  @Column({ type: 'varchar', length: 10 })
  entryType: 'debit' | 'credit';

  @Column({ type: 'bigint' })
  amountCoins: string;

  @Column({ type: 'varchar', length: 100 })
  referenceId: string;

  @Column({ type: 'varchar', length: 120, unique: true })
  idempotencyKey: string;

  @CreateDateColumn()
  createdAt: Date;
}
