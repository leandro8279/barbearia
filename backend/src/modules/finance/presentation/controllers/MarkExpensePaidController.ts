import { MarkExpensePaidDTO } from '@/modules/finance/application/dtos/MarkExpensePaidDTO';
import { MarkExpensePaidOutput } from '@/modules/finance/application/use-cases/MarkExpensePaidUseCase';
import { markExpensePaidParamsSchema } from '@/modules/finance/presentation/validators/markExpensePaid.schema';

import { HttpStatus } from '@/shared/constants/HttpStatus';
import { UnauthorizedError } from '@/shared/errors/UnauthorizedError';
import { IController, IRequest, IResponse } from '@/shared/interfaces/HttpInterface';
import { IUseCase } from '@/shared/interfaces/UseCaseInterface';

export class MarkExpensePaidController implements IController {
  constructor(private readonly markExpensePaidUseCase: IUseCase<MarkExpensePaidDTO, MarkExpensePaidOutput>) {}

  async handle(request: IRequest): Promise<IResponse> {
    if (!request.user) throw new UnauthorizedError('Token não informado');

    const { id } = markExpensePaidParamsSchema.parse(request.params ?? {});

    const result = await this.markExpensePaidUseCase.execute({ id, actorId: request.user.id });
    if (result.isLeft()) throw result.value;

    return { statusCode: HttpStatus.OK, body: result.value };
  }
}
