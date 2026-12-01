import { logger } from '@/config';
import { AppDataSource } from '@/config/database';

import {
  CreateExpenseUseCase,
  GetFinanceSummaryUseCase,
  ListExpenseCategoriesUseCase,
  ListExpensesUseCase,
  MarkExpensePaidUseCase,
} from '@/modules/finance/application/use-cases';
import { TypeOrmExpenseRepository, TypeOrmFinanceSummaryRepository } from '@/modules/finance/infra/repositories';
import {
  CreateExpenseController,
  GetFinanceSummaryController,
  ListExpenseCategoriesController,
  ListExpensesController,
  MarkExpensePaidController,
} from '@/modules/finance/presentation/controllers';
import { buildFinanceRoutes } from '@/modules/finance/presentation/routes/finance.routes';
import { TypeOrmUserRepository } from '@/modules/users';

import { makeAuthMiddleware } from '@/shared/middlewares/Auth.middleware';
import { tokenProvider } from '@/shared/providers';
import { TypeOrmAuditLogger } from '@/shared/providers/audit/TypeOrmAuditLogger';

import { Router } from 'express';

export function makeFinanceModule(): Router {
  const userRepository = new TypeOrmUserRepository(AppDataSource);
  const financeRepository = new TypeOrmFinanceSummaryRepository(AppDataSource);
  const expenseRepository = new TypeOrmExpenseRepository(AppDataSource);
  const auditLogger = new TypeOrmAuditLogger(AppDataSource, logger);

  return buildFinanceRoutes(
    {
      getFinanceSummary: new GetFinanceSummaryController(new GetFinanceSummaryUseCase(financeRepository)),
      listExpenses: new ListExpensesController(new ListExpensesUseCase(expenseRepository)),
      listExpenseCategories: new ListExpenseCategoriesController(new ListExpenseCategoriesUseCase()),
      createExpense: new CreateExpenseController(new CreateExpenseUseCase(expenseRepository, auditLogger)),
      markExpensePaid: new MarkExpensePaidController(new MarkExpensePaidUseCase(expenseRepository, auditLogger)),
    },
    makeAuthMiddleware(tokenProvider, userRepository),
  );
}
