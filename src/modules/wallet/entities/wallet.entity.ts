import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

export type WalletOwnerType = 'customer' | 'host' | 'agency' | 'platform';

@Entity('wallets')
@Index(['ownerType', 'ownerId'], { unique: true })
export class WalletEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 20 })
  ownerType: WalletOwnerType;

  @Column({ type: 'varchar', length: 64 })
  ownerId: string;

  @Column({ type: 'bigint', default: '0' })
  balanceCoins: string;

  @Column({ type: 'bigint', default: '0' })
  heldCoins: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
