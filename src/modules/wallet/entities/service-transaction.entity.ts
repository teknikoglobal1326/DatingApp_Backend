import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

export type ServiceTxType = 'Video Call' | '1:1 Chat' | 'Virtual Gift';

@Entity('service_transactions')
@Index(['customerId', 'createdAt'])
@Index(['hostId', 'createdAt'])
export class ServiceTransactionEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 30 })
  serviceType: ServiceTxType;

  @Column({ type: 'varchar', length: 64 })
  customerId: string;

  @Column({ type: 'varchar', length: 120 })
  customerName: string;

  @Column({ type: 'varchar', length: 64 })
  hostId: string;

  @Column({ type: 'varchar', length: 120 })
  hostName: string;

  @Column({ type: 'int' })
  hostLevel: number;

  @Column({ type: 'varchar', length: 120 })
  slabOrItem: string;

  @Column({ type: 'bigint' })
  userPaidCoins: string;

  @Column({ type: 'bigint' })
  hostCreditedCoins: string;

  @Column({ type: 'bigint' })
  adminCommissionCoins: string;

  @Column({ type: 'varchar', length: 120, unique: true })
  idempotencyKey: string;

  @CreateDateColumn()
  createdAt: Date;
}
