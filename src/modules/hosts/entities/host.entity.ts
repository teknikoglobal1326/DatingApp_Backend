import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

export type HostAvailability = 'online' | 'in_call' | 'busy' | 'offline';
export type HostApprovalStatus = 'pending' | 'approved' | 'rejected';

@Entity('hosts')
@Index(['approvalStatus', 'status'])
@Index(['agencyId', 'createdAt'])
export class HostEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 120 })
  name: string;

  @Column({ type: 'varchar', length: 20 })
  phone: string;

  @Column({ type: 'varchar', length: 80, default: '' })
  city: string;

  @Column({ type: 'uuid', nullable: true })
  agencyId: string | null;

  @Column({ type: 'json' })
  languages: string[];

  @Column({ type: 'int', default: 1 })
  level: number;

  @Column({ type: 'varchar', length: 500, default: '' })
  realImageUrl: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  adminOverrideImageUrl: string | null;

  @Column({ type: 'varchar', length: 20, default: 'offline' })
  status: HostAvailability;

  @Column({ type: 'varchar', length: 20, default: 'pending' })
  approvalStatus: HostApprovalStatus;

  @Column({ type: 'decimal', precision: 3, scale: 2, default: '4.80' })
  rating: string;

  @Column({ type: 'boolean', default: false })
  boosted: boolean;

  @Column({ type: 'int', default: 0 })
  totalCalls: number;

  @Column({ type: 'int', default: 0 })
  totalCallMinutes: number;

  @Column({ type: 'int', default: 0 })
  totalChats: number;

  @Column({ type: 'varchar', length: 8, default: '' })
  panLast4: string;

  @Column({ type: 'varchar', length: 120, default: '' })
  bankMasked: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @DeleteDateColumn()
  deletedAt: Date | null;
}
