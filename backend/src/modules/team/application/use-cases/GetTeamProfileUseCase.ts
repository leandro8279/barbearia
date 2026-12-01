import { IBarberRepository } from '@/modules/catalog/domain/repositories/BarberRepositoryInterface';
import { IServiceRepository } from '@/modules/catalog/domain/repositories/ServiceRepositoryInterface';
import { GetTeamProfileDTO, GetTeamProfileResponseDTO, toGetTeamProfileResponse } from '@/modules/team/application/dtos/GetTeamProfileDTO';
import { IUserRepository } from '@/modules/users';

import { Either, left, right } from '@/shared/core/Either';
import { NotFoundError } from '@/shared/errors/NotFoundError';
import { IUseCase } from '@/shared/interfaces/UseCaseInterface';

export type GetTeamProfileOutput = Either<NotFoundError, GetTeamProfileResponseDTO>;

export class GetTeamProfileUseCase implements IUseCase<GetTeamProfileDTO, GetTeamProfileOutput> {
  constructor(
    private readonly barberRepository: IBarberRepository,
    private readonly userRepository: IUserRepository,
    private readonly serviceRepository: IServiceRepository,
  ) {}

  async execute({ id }: GetTeamProfileDTO): Promise<GetTeamProfileOutput> {
    const barber = await this.barberRepository.findById(id);
    if (!barber) return left(new NotFoundError('Profissional'));

    const [user, services] = await Promise.all([this.userRepository.findById(barber.userId), this.serviceRepository.findAllActive()]);
    if (!user) return left(new NotFoundError('Usuário vinculado ao profissional'));

    return right(toGetTeamProfileResponse(barber, user, services));
  }
}
