import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('push_tokens')
@Index(['userId'])
export class PushTokenEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 64 })
  userId: string;

  @Column({ type: 'varchar', length: 20 })
  platform: 'android' | 'ios' | 'web';

  @Column({ type: 'varchar', length: 255 })
  fcmToken: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  voipToken: string | null;

  @CreateDateColumn()
  createdAt: Date;
}
