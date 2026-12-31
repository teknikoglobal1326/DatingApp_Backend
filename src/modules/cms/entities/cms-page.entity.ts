import { Column, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';

@Entity('cms_pages')
export class CmsPageEntity {
  @PrimaryColumn({ type: 'varchar', length: 60 })
  slug: string;

  @PrimaryColumn({ type: 'varchar', length: 10, default: 'en' })
  lang: string;

  @Column({ type: 'varchar', length: 160 })
  title: string;

  @Column({ type: 'longtext' })
  content: string;

  @UpdateDateColumn()
  updatedAt: Date;
}
