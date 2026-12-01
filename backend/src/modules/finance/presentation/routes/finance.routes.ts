import { ExpressControllerAdapter } from '@/shared/adapters/ExpressRouteAdapter';
import { IController } from '@/shared/interfaces/HttpInterface';
import { requirePermission } from '@/shared/middlewares/RequirePermission.middleware';

import { RequestHandler, Router } from 'express';

export interface FinanceControllers {
  getFinanceSummary: IController;
  listExpenses: IController;
  listExpenseCategories: IController;
  createExpense: IController;
  markExpensePaid: IController;
}

export function buildFinanceRoutes(controllers: FinanceControllers, auth: RequestHandler): Router {
  const router = Router();

  router.get('/admin/finance/summary', auth, requirePermission('finance.read'), ExpressControllerAdapter(controllers.getFinanceSummary));
  router.get('/admin/finance/expenses', auth, requirePermission('finance.read'), ExpressControllerAdapter(controllers.listExpenses));
  router.get(
    '/admin/finance/expense-categories',
    auth,
    requirePermission('finance.read'),
    ExpressControllerAdapter(controllers.listExpenseCategories),
  );
  router.post('/admin/finance/expenses', auth, requirePermission('finance.write'), ExpressControllerAdapter(controllers.createExpense));
  router.post(
    '/admin/finance/expenses/:id/mark-paid',
    auth,
    requirePermission('finance.write'),
    ExpressControllerAdapter(controllers.markExpensePaid),
  );

  return router;
}
