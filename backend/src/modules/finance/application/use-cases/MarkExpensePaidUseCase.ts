import { ExpenseResponseDTO, toExpenseResponse } from '@/modules/finance/application/dtos/ExpenseResponseDTO';
import { MarkExpensePaidDTO } from '@/modules/finance/application/dtos/MarkExpensePaidDTO';
import { ExpenseAlreadyPaidError } from '@/modules/finance/application/errors/ExpenseAlreadyPaidError';
import { IExpenseRepository } from '@/modules/finance/domain/repositories/ExpenseRepositoryInterface';

import { Either, left, right } from '@/shared/core/Either';
import { NotFoundError } from '@/shared/errors/NotFoundError';
import { IUseCase } from '@/shared/interfaces/UseCaseInterface';
import { IAuditLogger } from '@/shared/providers/audit/AuditLoggerInterface';

export type MarkExpensePaidOutput = Either<NotFoundError | ExpenseAlreadyPaidError, ExpenseResponseDTO>;

export class MarkExpensePaidUseCase implements IUseCase<MarkExpensePaidDTO, MarkExpensePaidOutput> {
  constructor(
    private readonly expenseRepository: IExpenseRepository,
    private readonly auditLogger: IAuditLogger,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async execute({ id, actorId }: MarkExpensePaidDTO): Promise<MarkExpensePaidOutput> {
    const expense = await this.expenseRepository.findById(id);
    if (!expense) return left(new NotFoundError('Despesa'));
    if (expense.status === 'paid') return left(new ExpenseAlreadyPaidError());

    const now = this.now();
    expense.markPaid(now);

    if (!(await this.expenseRepository.markPaid(expense))) return left(new ExpenseAlreadyPaidError());

    await this.auditLogger.log({
      actorId,
      action: 'expenses.mark-paid',
      entity: 'expenses',
      entityId: expense.id,
      details: { amountCents: expense.amountCents },
    });

    return right(toExpenseResponse(expense, now));
  }
}
