import { IServiceRepository } from '@/modules/catalog/domain/repositories/ServiceRepositoryInterface';
import { ListTeamServiceCatalogResponseDTO, toListTeamServiceCatalogResponse } from '@/modules/team/application/dtos/ListTeamServiceCatalogDTO';

import { IUseCase } from '@/shared/interfaces/UseCaseInterface';

export class ListTeamServiceCatalogUseCase implements IUseCase<void, ListTeamServiceCatalogResponseDTO> {
  constructor(private readonly serviceRepository: IServiceRepository) {}

  async execute(): Promise<ListTeamServiceCatalogResponseDTO> {
    return toListTeamServiceCatalogResponse(await this.serviceRepository.findAllActive());
  }
}
