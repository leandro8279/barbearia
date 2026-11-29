import { IBarberRepository } from '@/modules/catalog/domain/repositories/BarberRepositoryInterface';
import { ListTeamBarbersDTO, ListTeamBarbersResponseDTO, toTeamBarber } from '@/modules/team/application/dtos/ListTeamBarbersDTO';

import { hasPermission } from '@/shared/auth/hasPermission';
import { Either, left, right } from '@/shared/core/Either';
import { ForbiddenError } from '@/shared/errors/ForbiddenError';
import { IUseCase } from '@/shared/interfaces/UseCaseInterface';

export type ListTeamBarbersOutput = Either<ForbiddenError, ListTeamBarbersResponseDTO>;

export class ListTeamBarbersUseCase implements IUseCase<ListTeamBarbersDTO, ListTeamBarbersOutput> {
  constructor(private readonly barberRepository: IBarberRepository) {}

  async execute({ viewer }: ListTeamBarbersDTO): Promise<ListTeamBarbersOutput> {
    const ownOnly = viewer.role === 'barber';
    if (!ownOnly && !hasPermission(viewer, 'team.read')) return left(new ForbiddenError());

    const barbers = await this.barberRepository.findAll(ownOnly ? { userId: viewer.id } : {});

    return right(barbers.map(toTeamBarber).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')));
  }
}
