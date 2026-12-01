import { Column, Entity, Index, PrimaryColumn } from 'typeorm';

import type { TimeRange } from '@/modules/settings/domain/entities/Unit';

@Entity('schedules')
@Index('UQ_schedules_barber_weekday', ['barberId', 'weekday'], { unique: true })
export class ScheduleEntity {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id!: string;

  @Column({ type: 'varchar', length: 36, name: 'barber_id' })
  barberId!: string;

  @Column({ type: 'integer' })
  weekday!: number;

  @Column({ type: 'simple-json', default: '[]' })
  ranges!: TimeRange[];

  @Column({ type: 'simple-json', default: '[]' })
  breaks!: TimeRange[];
}
