import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

export type CallStatus =
  | 'initiated'
  | 'ringing'
  | 'accepted'
  | 'active'
  | 'reconnecting'
  | 'ended'
  | 'rejected'
  | 'missed'
  | 'failed'
  | 'cancelled';

@Entity('call_sessions')
@Index(['customerId', 'createdAt'])
@Index(['hostId', 'createdAt'])
export class CallSessionEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 64 })
  customerId: string;

  @Column({ type: 'varchar', length: 120 })
  customerName: string;

  @Column({ type: 'varchar', length: 64 })
  hostId: string;

  @Column({ type: 'varchar', length: 120 })
  hostName: string;

  @Column({ type: 'int' })
  hostLevelSnapshot: number;

  @Column({ type: 'varchar', length: 60 })
  slabLabelSnapshot: string;

  @Column({ type: 'bigint' })
  userPriceCoinsSnapshot: string;

  @Column({ type: 'bigint' })
  hostEarningCoinsSnapshot: string;

  @Column({ type: 'varchar', length: 20, default: 'ringing' })
  status: CallStatus;

  @Column({ type: 'boolean', default: false })
  customerJoined: boolean;

  @Column({ type: 'boolean', default: false })
  hostJoined: boolean;

  @Column({ type: 'int', default: 0 })
  billedMinutes: number;

  @Column({ type: 'varchar', length: 60, nullable: true })
  endReason: string | null;

  @Column({ type: 'datetime', nullable: true })
  startedAt: Date | null;

  @Column({ type: 'datetime', nullable: true })
  endedAt: Date | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
