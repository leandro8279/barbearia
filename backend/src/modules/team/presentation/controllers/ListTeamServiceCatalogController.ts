import { ListTeamServiceCatalogResponseDTO } from '@/modules/team/application/dtos/ListTeamServiceCatalogDTO';

import { HttpStatus } from '@/shared/constants/HttpStatus';
import { IController, IRequest, IResponse } from '@/shared/interfaces/HttpInterface';
import { IUseCase } from '@/shared/interfaces/UseCaseInterface';

export class ListTeamServiceCatalogController implements IController {
  constructor(private readonly listTeamServiceCatalogUseCase: IUseCase<void, ListTeamServiceCatalogResponseDTO>) {}

  async handle(_request: IRequest): Promise<IResponse> {
    const body = await this.listTeamServiceCatalogUseCase.execute();

    return { statusCode: HttpStatus.OK, body };
  }
}
