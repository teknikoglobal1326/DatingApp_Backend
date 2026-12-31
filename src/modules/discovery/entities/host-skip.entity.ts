import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('host_skips')
@Index(['customerId', 'createdAt'])
export class HostSkipEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 64 })
  customerId: string;

  @Column({ type: 'uuid' })
  hostId: string;

  @Column({ type: 'datetime' })
  cooldownUntil: Date;

  @CreateDateColumn()
  createdAt: Date;
}
