import { CreateExpenseDTO } from '@/modules/finance/application/dtos/CreateExpenseDTO';
import { ExpenseResponseDTO } from '@/modules/finance/application/dtos/ExpenseResponseDTO';
import { findCategoryName } from '@/modules/finance/domain/services/expenseCategories';
import { parseBoundary } from '@/modules/finance/domain/services/financeCalendar';
import { createExpenseBodySchema } from '@/modules/finance/presentation/validators/createExpense.schema';

import { HttpStatus } from '@/shared/constants/HttpStatus';
import { UnauthorizedError } from '@/shared/errors/UnauthorizedError';
import { IController, IRequest, IResponse } from '@/shared/interfaces/HttpInterface';
import { IUseCase } from '@/shared/interfaces/UseCaseInterface';

export class CreateExpenseController implements IController {
  constructor(private readonly createExpenseUseCase: IUseCase<CreateExpenseDTO, ExpenseResponseDTO>) {}

  async handle(request: IRequest): Promise<IResponse> {
    if (!request.user) throw new UnauthorizedError('Token não informado');

    const { category, dueAt, ...body } = createExpenseBodySchema.parse(request.body);

    const expense = await this.createExpenseUseCase.execute({
      ...body,
      category: findCategoryName(category)!, // o schema já garantiu que existe
      dueAt: parseBoundary(dueAt, false)!, // idem
      actorId: request.user.id,
    });

    return { statusCode: HttpStatus.CREATED, body: expense };
  }
}
