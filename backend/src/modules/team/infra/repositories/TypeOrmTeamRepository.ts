import { PasswordResetEntity } from '@/modules/auth/infra/entities/PasswordResetEntity';
import { BarberEntity } from '@/modules/catalog/infra/entities/BarberEntity';
import { BarberServiceEntity } from '@/modules/catalog/infra/entities/BarberServiceEntity';
import { BarberMapper } from '@/modules/catalog/infra/mappers/BarberMapper';
import { ITeamRepository, NewTeamProfile } from '@/modules/team/domain/repositories/TeamRepositoryInterface';
import { CpfAlreadyExistsError, EmailAlreadyExistsError, PhoneAlreadyExistsError, User } from '@/modules/users';
import { UserEntity } from '@/modules/users/infra/entities/UserEntity';
import { UserMapper } from '@/modules/users/infra/mappers/UserMapper';

import { DataSource, Not, QueryFailedError } from 'typeorm';

class LastAdminRollback extends Error {}

export class TypeOrmTeamRepository implements ITeamRepository {
  constructor(private readonly dataSource: DataSource) {}

  async countOtherActiveAdmins(excludeUserId: string): Promise<number> {
    return this.dataSource.getRepository(UserEntity).count({ where: { role: 'admin', active: true, id: Not(excludeUserId) } });
  }

  async saveAccess(member: User, { guardLastAdmin }: { guardLastAdmin: boolean }): Promise<boolean> {
    try {
      await this.dataSource.transaction(async (manager) => {
        await manager.update(
          UserEntity,
          { id: member.id },
          {
            role: member.role,
            active: member.active,
            permissions: member.permissions,
            tokenVersion: member.tokenVersion,
            updatedAt: member.updatedAt,
          },
        );

        // Só atende como barbeiro quem está ativo e com papel de barbeiro.
        await manager.update(BarberEntity, { userId: member.id }, { active: member.active && member.role === 'barber' });

        if (guardLastAdmin && (await manager.count(UserEntity, { where: { role: 'admin', active: true } })) === 0) {
          throw new LastAdminRollback();
        }
      });

      return true;
    } catch (error) {
      if (error instanceof LastAdminRollback) return false;
      throw error;
    }
  }

  async createProfile({ user, barber, invite }: NewTeamProfile): Promise<void> {
    try {
      await this.dataSource.transaction(async (manager) => {
        await manager.save(UserEntity, manager.create(UserEntity, UserMapper.toPersistence(user)));
        await manager.insert(BarberEntity, BarberMapper.toPersistence(barber));
        await manager.insert(
          BarberServiceEntity,
          barber.serviceLinks.map(({ serviceId, commissionPct }) => ({ barberId: barber.id, serviceId, commissionPct })),
        );

        if (invite) {
          await manager.delete(PasswordResetEntity, { userId: user.id });
          await manager.insert(PasswordResetEntity, { ...invite, userId: user.id });
        }
      });
    } catch (error) {
      throw this.translateConstraintError(error);
    }
  }

  private translateConstraintError(error: unknown): unknown {
    if (!(error instanceof QueryFailedError)) return error;

    const { code, message } = error.driverError as { code?: string; message?: string };
    if (code !== 'SQLITE_CONSTRAINT_UNIQUE') return error;

    if (message?.includes('users.email')) return new EmailAlreadyExistsError();
    if (message?.includes('users.cpf')) return new CpfAlreadyExistsError();
    if (message?.includes('users.phone')) return new PhoneAlreadyExistsError();

    return error;
  }
}
