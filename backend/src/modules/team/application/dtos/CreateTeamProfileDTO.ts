import type { Barber } from '@/modules/catalog/domain/entities/Barber';
import { toUserResponse, User, UserResponseDTO } from '@/modules/users';

export interface CreateTeamProfileDTO {
  name: string;
  email: string;
  phone: string;
  cpf: string;
  pixKey: string;
  photo: string;
  bio: string;
  specialties: string[];
  commissionServicePct: number;
  commissionProductPct: number;
  active: boolean;
  services: Array<{ serviceId: string; commissionPct: number | null }>;
  actorId: string;
}

export interface TeamProfileBarberDTO {
  id: string;
  slug: string;
  bio: string;
  specialties: string[];
  photo: string | null;
  pixKey: string | null;
  commissionServicePct: number;
  commissionProductPct: number;
  active: boolean;
}

export interface CreateTeamProfileResponseDTO {
  barber: TeamProfileBarberDTO;
  user: Omit<UserResponseDTO, 'tokenVersion'>;
  inviteToken: string | null;
  inviteSent: boolean;
}

export function toCreateTeamProfileResponse(
  barber: Barber,
  user: User,
  inviteToken: string | null,
  inviteSent: boolean,
): CreateTeamProfileResponseDTO {
  const { tokenVersion: _tokenVersion, ...safeUser } = toUserResponse(user);

  return {
    barber: {
      id: barber.id,
      slug: barber.slug,
      bio: barber.bio,
      specialties: barber.specialties,
      photo: barber.photo,
      pixKey: barber.pixKey,
      commissionServicePct: barber.commissionServicePct,
      commissionProductPct: barber.commissionProductPct,
      active: barber.active,
    },
    user: safeUser,
    inviteToken,
    inviteSent,
  };
}
