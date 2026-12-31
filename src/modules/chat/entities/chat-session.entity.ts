import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

export type ChatSessionStatus = 'requested' | 'active' | 'paused_idle' | 'ended';

@Entity('chat_sessions')
@Index(['customerId', 'hostId'])
export class ChatSessionEntity {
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

  @Column({ type: 'bigint' })
  userPriceCoinsPerMin: string;

  @Column({ type: 'bigint' })
  hostEarningCoinsPerMin: string;

  @Column({ type: 'varchar', length: 20, default: 'requested' })
  status: ChatSessionStatus;

  @Column({ type: 'boolean', default: false })
  hostReplied: boolean;

  @Column({ type: 'int', default: 0 })
  billedMinutes: number;

  @Column({ type: 'datetime', nullable: true })
  lastMessageAt: Date | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
