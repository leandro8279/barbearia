import type { Barber } from '@/modules/catalog/domain/entities/Barber';

export interface TimeOffBarberDTO {
  id: string;
  name: string;
  photo: string | null;
  specialties: string[];
  active: boolean;
}

export type ListTimeOffBarbersResponseDTO = TimeOffBarberDTO[];

export function toListTimeOffBarbersResponse(barbers: Barber[]): ListTimeOffBarbersResponseDTO {
  return barbers
    .map(({ id, name, photo, specialties, active }) => ({ id, name, photo: photo || null, specialties, active }))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
}
