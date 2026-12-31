import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

export type GiftCategory = 'Classic' | 'Luxury' | 'Lucky' | 'VIP';

@Entity('virtual_gifts')
export class VirtualGiftEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 100 })
  name: string;

  @Column({ type: 'varchar', length: 20 })
  category: GiftCategory;

  @Column({ type: 'bigint' })
  coins: string;

  @Column({ type: 'varchar', length: 20, default: 'Lottie' })
  animationType: 'Lottie' | 'SVGA' | 'MP4';

  @Column({ type: 'boolean', default: true })
  active: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @DeleteDateColumn()
  deletedAt: Date | null;
}
