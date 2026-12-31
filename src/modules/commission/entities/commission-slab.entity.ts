import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('commission_slabs')
@Index(['level', 'serviceType'])
export class CommissionSlabEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'int' })
  level: number;

  @Column({ type: 'varchar', length: 16 })
  serviceType: 'video' | 'chat';

  @Column({ type: 'varchar', length: 60 })
  durationLabel: string;

  @Column({ type: 'bigint' })
  userPriceCoins: string;

  @Column({ type: 'bigint' })
  hostEarningCoins: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
