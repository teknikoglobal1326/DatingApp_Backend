import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

export type WalletTxType =
  | 'coin_recharge'
  | 'level_bonus'
  | 'admin_adjustment'
  | 'withdrawal'
  | 'refund';

@Entity('wallet_transactions')
@Index(['userType', 'actorId', 'createdAt'])
export class WalletTransactionEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 20 })
  userType: 'Customer' | 'Host';

  @Column({ type: 'varchar', length: 64 })
  actorId: string;

  @Column({ type: 'varchar', length: 120 })
  actorName: string;

  @Column({ type: 'varchar', length: 30 })
  type: WalletTxType;

  @Column({ type: 'bigint' })
  coins: string;

  @Column({ type: 'bigint', nullable: true })
  amountInrPaise: string | null;

  @Column({ type: 'varchar', length: 140 })
  gatewayOrRef: string;

  @Column({ type: 'varchar', length: 20, default: 'Success' })
  status: 'Success' | 'Pending' | 'Failed';

  @CreateDateColumn()
  createdAt: Date;
}
