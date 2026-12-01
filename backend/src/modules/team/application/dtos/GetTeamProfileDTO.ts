import type { Barber } from '@/modules/catalog/domain/entities/Barber';
import type { Service } from '@/modules/catalog/domain/entities/Service';
import { TeamServiceCatalogItemDTO, toListTeamServiceCatalogResponse } from '@/modules/team/application/dtos/ListTeamServiceCatalogDTO';

import type { User } from '@/modules/users';

export interface GetTeamProfileDTO {
  id: string;
}

export interface GetTeamProfileResponseDTO {
  barber: {
    id: string;
    slug: string;
    bio: string;
    specialties: string[];
    photo: string | null;
    pixKey: string;
    commissionServicePct: number;
    commissionProductPct: number;
    active: boolean;
  };
  user: {
    id: string;
    name: string;
    email: string;
    phone: string;
    cpf: string;
    role: string;
    active: boolean;
    hasPassword: boolean;
  };
  services: TeamServiceCatalogItemDTO[];
}

export function toGetTeamProfileResponse(barber: Barber, user: User, services: Service[]): GetTeamProfileResponseDTO {
  return {
    barber: {
      id: barber.id,
      slug: barber.slug,
      bio: barber.bio,
      specialties: barber.specialties,
      photo: barber.photo,
      pixKey: barber.pixKey ?? '',
      commissionServicePct: barber.commissionServicePct,
      commissionProductPct: barber.commissionProductPct,
      active: barber.active,
    },
    user: {
      id: user.id,
      name: user.name,
      email: user.email ?? '',
      phone: user.phone ?? '',
      cpf: user.cpf ?? '',
      role: user.role,
      active: user.active,
      hasPassword: Boolean(user.passwordHash),
    },
    services: toListTeamServiceCatalogResponse(services).map((item) => ({
      ...item,
      assigned: barber.isAssignedTo(item.serviceId),
      commissionPct: barber.commissionFor(item.serviceId),
    })),
  };
}
