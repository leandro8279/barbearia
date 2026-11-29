import { IBarberRepository } from '@/modules/catalog/domain/repositories/BarberRepositoryInterface';
import { ListTimeOffBarbersResponseDTO, toListTimeOffBarbersResponse } from '@/modules/team/application/dtos/ListTimeOffBarbersDTO';

import { IUseCase } from '@/shared/interfaces/UseCaseInterface';

export class ListTimeOffBarbersUseCase implements IUseCase<void, ListTimeOffBarbersResponseDTO> {
  constructor(private readonly barberRepository: IBarberRepository) {}

  async execute(): Promise<ListTimeOffBarbersResponseDTO> {
    return toListTimeOffBarbersResponse(await this.barberRepository.find());
  }
}
