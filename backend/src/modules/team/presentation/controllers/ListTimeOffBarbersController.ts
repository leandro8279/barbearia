import { ListTimeOffBarbersResponseDTO } from '@/modules/team/application/dtos/ListTimeOffBarbersDTO';

import { HttpStatus } from '@/shared/constants/HttpStatus';
import { IController, IRequest, IResponse } from '@/shared/interfaces/HttpInterface';
import { IUseCase } from '@/shared/interfaces/UseCaseInterface';

export class ListTimeOffBarbersController implements IController {
  constructor(private readonly listTimeOffBarbersUseCase: IUseCase<void, ListTimeOffBarbersResponseDTO>) {}

  async handle(_request: IRequest): Promise<IResponse> {
    const body = await this.listTimeOffBarbersUseCase.execute();

    return { statusCode: HttpStatus.OK, body };
  }
}
