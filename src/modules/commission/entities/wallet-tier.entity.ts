import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('wallet_tiers')
export class WalletTierEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 40, unique: true })
  name: string;

  @Column({ type: 'bigint' })
  minCoins: string;

  @Column({ type: 'varchar', length: 100 })
  bonusCoinsLabel: string;

  @Column({ type: 'varchar', length: 40, nullable: true })
  badgeText: string | null;

  @Column({ type: 'varchar', length: 20, default: '#FFB800' })
  color: string;

  @UpdateDateColumn()
  updatedAt: Date;
}
