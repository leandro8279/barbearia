import type { Barber } from '@/modules/catalog/domain/entities/Barber';

export interface IBarberRepository {
  findActive(): Promise<Barber[]>;
  findAll(filter?: { userId?: string }): Promise<Barber[]>;
  find(): Promise<Barber[]>;
  findById(id: string): Promise<Barber | null>;
}
