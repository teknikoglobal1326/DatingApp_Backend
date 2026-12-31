import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

export type AgencyStatus = 'pending' | 'verified' | 'rejected' | 'suspended';

@Entity('agencies')
export class AgencyEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 32, unique: true })
  code: string;

  @Column({ type: 'varchar', length: 140 })
  name: string;

  @Column({ type: 'varchar', length: 120 })
  ownerName: string;

  @Column({ type: 'int', default: 20 })
  commissionPct: number;

  @Column({ type: 'varchar', length: 20, default: 'pending' })
  status: AgencyStatus;

  @Column({ type: 'varchar', length: 120, default: '' })
  bankMasked: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @DeleteDateColumn()
  deletedAt: Date | null;
}
