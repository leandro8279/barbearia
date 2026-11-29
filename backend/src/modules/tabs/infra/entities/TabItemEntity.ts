import { Column, Entity, Index, PrimaryColumn } from 'typeorm';

import type { TabItemKind } from '@/modules/tabs/domain/entities/Tab';

@Entity('tab_items')
@Index('IDX_tab_items_tab', ['tabId'])
export class TabItemEntity {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id!: string;

  @Column({ type: 'varchar', length: 36, name: 'tab_id' })
  tabId!: string;

  @Column({ type: 'varchar', length: 20 })
  kind!: TabItemKind;

  /** Id do serviço/produto de origem. Sem FK: o item é um snapshot e sobrevive à exclusão do catálogo. */
  @Column({ type: 'varchar', length: 36, name: 'ref_id', nullable: true })
  refId!: string | null;

  @Column({ type: 'varchar', length: 120 })
  name!: string;

  @Column({ type: 'integer', default: 1 })
  qty!: number;

  /** Em centavos, snapshot. */
  @Column({ type: 'integer', name: 'unit_price' })
  unitPrice!: number;

  /** Desconto do item, em centavos. */
  @Column({ type: 'integer', default: 0 })
  discount!: number;

  @Column({ type: 'varchar', length: 36, name: 'barber_id', nullable: true })
  barberId!: string | null;

  /** Snapshot da comissão no momento da venda. */
  @Column({ type: 'integer', name: 'commission_pct', default: 0 })
  commissionPct!: number;
}
