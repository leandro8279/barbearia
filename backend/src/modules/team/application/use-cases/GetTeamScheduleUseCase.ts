import { IBarberRepository } from '@/modules/catalog/domain/repositories/BarberRepositoryInterface';
import { IUnitRepository } from '@/modules/settings/domain/repositories/UnitRepositoryInterface';
import { GetTeamScheduleDTO, GetTeamScheduleResponseDTO, toGetTeamScheduleResponse } from '@/modules/team/application/dtos/GetTeamScheduleDTO';
import { ITeamScheduleRepository } from '@/modules/team/domain/repositories/TeamScheduleRepositoryInterface';

import { Either, left, right } from '@/shared/core/Either';
import { NotFoundError } from '@/shared/errors/NotFoundError';
import { IUseCase } from '@/shared/interfaces/UseCaseInterface';

export type GetTeamScheduleOutput = Either<NotFoundError, GetTeamScheduleResponseDTO>;

export class GetTeamScheduleUseCase implements IUseCase<GetTeamScheduleDTO, GetTeamScheduleOutput> {
  constructor(
    private readonly barberRepository: IBarberRepository,
    private readonly scheduleRepository: ITeamScheduleRepository,
    private readonly unitRepository: IUnitRepository,
  ) {}

  async execute({ id }: GetTeamScheduleDTO): Promise<GetTeamScheduleOutput> {
    const barber = await this.barberRepository.findById(id);
    if (!barber) return left(new NotFoundError('Profissional'));

    const [schedules, unit] = await Promise.all([this.scheduleRepository.findByBarber(id), this.unitRepository.findPrimary()]);

    return right(toGetTeamScheduleResponse(barber, schedules, unit?.businessHours ?? []));
  }
}
