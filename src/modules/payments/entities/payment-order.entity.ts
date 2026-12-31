import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

export type PaymentOrderStatus =
  | 'created'
  | 'pending'
  | 'success'
  | 'failed'
  | 'refunded';

@Entity('payment_orders')
@Index(['customerId', 'createdAt'])
export class PaymentOrderEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 64 })
  customerId: string;

  @Column({ type: 'varchar', length: 120 })
  customerName: string;

  @Column({ type: 'uuid' })
  packageId: string;

  @Column({ type: 'bigint' })
  coinsToCredit: string;

  @Column({ type: 'bigint' })
  amountInrPaise: string;

  @Column({ type: 'varchar', length: 80, unique: true })
  razorpayOrderId: string;

  @Column({ type: 'varchar', length: 80, nullable: true, unique: true })
  razorpayPaymentId: string | null;

  @Column({ type: 'varchar', length: 20, default: 'created' })
  status: PaymentOrderStatus;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
