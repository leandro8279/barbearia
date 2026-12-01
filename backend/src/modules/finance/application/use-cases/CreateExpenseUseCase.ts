import { CreateExpenseDTO } from '@/modules/finance/application/dtos/CreateExpenseDTO';
import { ExpenseResponseDTO, toExpenseResponse } from '@/modules/finance/application/dtos/ExpenseResponseDTO';
import { Expense } from '@/modules/finance/domain/entities/Expense';
import { IExpenseRepository } from '@/modules/finance/domain/repositories/ExpenseRepositoryInterface';

import { IUseCase } from '@/shared/interfaces/UseCaseInterface';
import { IAuditLogger } from '@/shared/providers/audit/AuditLoggerInterface';

export class CreateExpenseUseCase implements IUseCase<CreateExpenseDTO, ExpenseResponseDTO> {
  constructor(
    private readonly expenseRepository: IExpenseRepository,
    private readonly auditLogger: IAuditLogger,
  ) {}

  async execute({ actorId, ...data }: CreateExpenseDTO): Promise<ExpenseResponseDTO> {
    const expense = Expense.create(data);
    await this.expenseRepository.create(expense);

    await this.auditLogger.log({
      actorId,
      action: 'finance.expense.create',
      entity: 'expenses',
      entityId: expense.id,
      details: { category: expense.category, amountCents: expense.amountCents },
    });

    return toExpenseResponse(expense, expense.createdAt);
  }
}
