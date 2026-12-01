import { CreateTimeOffDTO } from '@/modules/team/application/dtos/CreateTimeOffDTO';
import { CreateTimeOffOutput } from '@/modules/team/application/use-cases/CreateTimeOffUseCase';
import { createTimeOffBodySchema } from '@/modules/team/presentation/validators/createTimeOff.schema';

import { HttpStatus } from '@/shared/constants/HttpStatus';
import { UnauthorizedError } from '@/shared/errors/UnauthorizedError';
import { IController, IRequest, IResponse } from '@/shared/interfaces/HttpInterface';
import { IUseCase } from '@/shared/interfaces/UseCaseInterface';

export class CreateTimeOffController implements IController {
  constructor(private readonly createTimeOffUseCase: IUseCase<CreateTimeOffDTO, CreateTimeOffOutput>) {}

  async handle(request: IRequest): Promise<IResponse> {
    if (!request.user) throw new UnauthorizedError('Token não informado');

    const body = createTimeOffBodySchema.parse(request.body);

    const result = await this.createTimeOffUseCase.execute({ ...body, actorId: request.user.id });
    if (result.isLeft()) throw result.value;

    return { statusCode: HttpStatus.CREATED, body: result.value };
  }
}
