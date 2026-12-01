import type { Barber } from '@/modules/catalog/domain/entities/Barber';
import type { TeamInvite } from '@/modules/team/domain/repositories/TeamInviteRepositoryInterface';
import type { User } from '@/modules/users';

export interface NewTeamProfile {
  user: User;
  barber: Barber;
  invite: TeamInvite | null;
}

export interface ITeamRepository {
  countOtherActiveAdmins(excludeUserId: string): Promise<number>;
  saveAccess(member: User, options: { guardLastAdmin: boolean }): Promise<boolean>;
  createProfile(input: NewTeamProfile): Promise<void>;
}
