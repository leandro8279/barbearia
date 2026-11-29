import { Column, CreateDateColumn, Entity, Index, PrimaryColumn } from 'typeorm';

import type { TabStatus } from '@/modules/tabs/domain/entities/Tab';

@Entity('tabs')
@Index('IDX_tabs_customer', ['customerId'])
@Index('IDX_tabs_appointment', ['appointmentId'])
export class TabEntity {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id!: string;

  /** Null = comanda avulsa (sem agendamento). */
  @Column({ type: 'varchar', length: 36, name: 'appointment_id', nullable: true })
  appointmentId!: string | null;

  @Column({ type: 'varchar', length: 36, name: 'customer_id' })
  customerId!: string;

  @Column({ type: 'varchar', length: 20, default: 'open' })
  status!: TabStatus;

  /** Desconto da comanda inteira, em centavos (o de cada item fica no item). */
  @Column({ type: 'integer', default: 0 })
  discount!: number;

  /** Gorjeta, em centavos. */
  @Column({ type: 'integer', default: 0 })
  tip!: number;

  @Column({ type: 'datetime', name: 'closed_at', nullable: true })
  closedAt!: Date | null;

  @CreateDateColumn({ type: 'datetime', name: 'created_at' })
  createdAt!: Date;
}
