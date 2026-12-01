import { ExpenseResponseDTO, toExpenseResponse } from '@/modules/finance/application/dtos/ExpenseResponseDTO';
import { UpdateExpenseDTO } from '@/modules/finance/application/dtos/UpdateExpenseDTO';
import { IExpenseRepository } from '@/modules/finance/domain/repositories/ExpenseRepositoryInterface';

import { hasPermission } from '@/shared/auth/hasPermission';
import { Either, left, right } from '@/shared/core/Either';
import { ForbiddenError } from '@/shared/errors/ForbiddenError';
import { NotFoundError } from '@/shared/errors/NotFoundError';
import { IUseCase } from '@/shared/interfaces/UseCaseInterface';
import { IAuditLogger } from '@/shared/providers/audit/AuditLoggerInterface';

export type UpdateExpenseOutput = Either<NotFoundError | ForbiddenError, ExpenseResponseDTO>;

export class UpdateExpenseUseCase implements IUseCase<UpdateExpenseDTO, UpdateExpenseOutput> {
  constructor(
    private readonly expenseRepository: IExpenseRepository,
    private readonly auditLogger: IAuditLogger,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async execute({ id, viewer, ...changes }: UpdateExpenseDTO): Promise<UpdateExpenseOutput> {
    const expense = await this.expenseRepository.findById(id);
    if (!expense) return left(new NotFoundError('Despesa'));
    if (expense.status === 'paid' && !hasPermission(viewer, 'finance.manage')) return left(new ForbiddenError());

    expense.update(changes);
    await this.expenseRepository.update(expense);

    await this.auditLogger.log({
      actorId: viewer.id,
      action: 'finance.expense.update',
      entity: 'expenses',
      entityId: id,
      details: { status: expense.status, category: expense.category, amountCents: expense.amountCents },
    });

    return right(toExpenseResponse(expense, this.now()));
  }
}
