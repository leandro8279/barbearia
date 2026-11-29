import { Column, CreateDateColumn, Entity, Index, PrimaryColumn } from 'typeorm';

import type { TimeBlockType } from '@/modules/team/domain/entities/TimeBlock';

@Entity('time_blocks')
@Index('IDX_time_blocks_barber_start', ['barberId', 'start'])
export class TimeBlockEntity {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id!: string;

  @Column({ type: 'varchar', length: 36, name: 'barber_id' })
  barberId!: string;

  @Column({ type: 'datetime', name: 'start_at' })
  start!: Date;

  @Column({ type: 'datetime', name: 'end_at' })
  end!: Date;

  @Column({ type: 'varchar', length: 20 })
  type!: TimeBlockType;

  @Column({ type: 'varchar', length: 120 })
  reason!: string;

  @CreateDateColumn({ type: 'datetime', name: 'created_at' })
  createdAt!: Date;
}
