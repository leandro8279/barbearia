import { UpdateExpenseDTO } from '@/modules/finance/application/dtos/UpdateExpenseDTO';
import { UpdateExpenseOutput } from '@/modules/finance/application/use-cases/UpdateExpenseUseCase';
import { updateExpenseBodySchema, updateExpenseParamsSchema } from '@/modules/finance/presentation/validators/updateExpense.schema';

import { HttpStatus } from '@/shared/constants/HttpStatus';
import { UnauthorizedError } from '@/shared/errors/UnauthorizedError';
import { IController, IRequest, IResponse } from '@/shared/interfaces/HttpInterface';
import { IUseCase } from '@/shared/interfaces/UseCaseInterface';

export class UpdateExpenseController implements IController {
  constructor(private readonly updateExpenseUseCase: IUseCase<UpdateExpenseDTO, UpdateExpenseOutput>) {}

  async handle(request: IRequest): Promise<IResponse> {
    if (!request.user) throw new UnauthorizedError('Token não informado');

    const { id } = updateExpenseParamsSchema.parse(request.params ?? {});
    const body = updateExpenseBodySchema.parse(request.body);

    const result = await this.updateExpenseUseCase.execute({ ...body, id, viewer: request.user });
    if (result.isLeft()) throw result.value;

    return { statusCode: HttpStatus.OK, body: result.value };
  }
}
