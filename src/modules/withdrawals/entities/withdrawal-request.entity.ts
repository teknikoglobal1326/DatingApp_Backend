import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

export type PayoutStatus = 'Pending' | 'Paid' | 'Rejected' | 'Failed';

@Entity('withdrawal_requests')
@Index(['ownerType', 'ownerId', 'createdAt'])
export class WithdrawalRequestEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 20 })
  ownerType: 'Host' | 'Agency';

  @Column({ type: 'varchar', length: 64 })
  ownerId: string;

  @Column({ type: 'varchar', length: 120 })
  ownerName: string;

  @Column({ type: 'bigint' })
  coins: string;

  @Column({ type: 'bigint' })
  amountInrPaise: string;

  @Column({ type: 'varchar', length: 140 })
  payoutMethod: string;

  @Column({ type: 'varchar', length: 20, default: 'Submitted' })
  kycStatus: 'Submitted' | 'Approved' | 'Rejected';

  @Column({ type: 'varchar', length: 20, default: 'Pending' })
  payoutStatus: PayoutStatus;

  @Column({ type: 'varchar', length: 80, nullable: true })
  utr: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  rejectionReason: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
