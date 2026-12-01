import { Column, Entity, PrimaryColumn } from 'typeorm';

import type { TimeRange } from '@/modules/settings/domain/entities/Unit';

@Entity('barber_schedules')
export class BarberScheduleEntity {
  @PrimaryColumn({ type: 'varchar', length: 36, name: 'barber_id' })
  barberId!: string;

  @PrimaryColumn({ type: 'integer' })
  weekday!: number;

  @Column({ type: 'simple-json', default: '[]' })
  ranges!: TimeRange[];

  @Column({ type: 'simple-json', default: '[]' })
  breaks!: TimeRange[];
}
