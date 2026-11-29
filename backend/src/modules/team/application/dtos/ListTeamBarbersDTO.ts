import type { Barber } from '@/modules/catalog/domain/entities/Barber';

import type { ITokenPayload } from '@/shared/interfaces/HttpInterface';

export interface ListTeamBarbersDTO {
  viewer: ITokenPayload;
}

export interface TeamBarberDTO {
  id: string;
  name: string;
  photo: string | null;
  specialties: string[];
  active: boolean;
}

export type ListTeamBarbersResponseDTO = TeamBarberDTO[];

export function toTeamBarber(barber: Barber): TeamBarberDTO {
  return { id: barber.id, name: barber.name, photo: barber.photo, specialties: barber.specialties, active: barber.active };
}
