import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('host_follows')
@Index(['customerId', 'hostId'], { unique: true })
export class HostFollowEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 64 })
  customerId: string;

  @Column({ type: 'uuid' })
  hostId: string;

  @CreateDateColumn()
  createdAt: Date;
}
