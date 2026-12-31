import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('host_levels')
export class HostLevelEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'int', unique: true })
  level: number;

  @Column({ type: 'varchar', length: 120 })
  title: string;

  @Column({ type: 'int', default: 0 })
  requiredCallMinutes: number;

  @Column({ type: 'bigint', default: '0' })
  levelUpBonusCoins: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
