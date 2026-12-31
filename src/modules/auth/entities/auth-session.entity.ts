import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { AuthAudience } from '../../../common/constants/error-codes';

@Entity('auth_sessions')
@Index(['userId', 'audience'])
export class AuthSessionEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 64 })
  userId: string;

  @Column({ type: 'varchar', length: 20 })
  audience: AuthAudience;

  @Column({ type: 'varchar', length: 64 })
  tokenFamily: string;

  @Column({ type: 'varchar', length: 128 })
  refreshTokenHash: string;

  @Column({ type: 'boolean', default: false })
  revoked: boolean;

  @Column({ type: 'datetime' })
  expiresAt: Date;

  @CreateDateColumn()
  createdAt: Date;
}
