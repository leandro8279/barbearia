import { ListTeamBarbersDTO } from '@/modules/team/application/dtos/ListTeamBarbersDTO';
import { ListTeamBarbersOutput } from '@/modules/team/application/use-cases/ListTeamBarbersUseCase';

import { HttpStatus } from '@/shared/constants/HttpStatus';
import { UnauthorizedError } from '@/shared/errors/UnauthorizedError';
import { IController, IRequest, IResponse } from '@/shared/interfaces/HttpInterface';
import { IUseCase } from '@/shared/interfaces/UseCaseInterface';

export class ListTeamBarbersController implements IController {
  constructor(private readonly listTeamBarbersUseCase: IUseCase<ListTeamBarbersDTO, ListTeamBarbersOutput>) {}

  async handle(request: IRequest): Promise<IResponse> {
    if (!request.user) throw new UnauthorizedError('Token não informado');

    const result = await this.listTeamBarbersUseCase.execute({ viewer: request.user });
    if (result.isLeft()) throw result.value;

    return { statusCode: HttpStatus.OK, body: result.value };
  }
}
