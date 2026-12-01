import { HttpStatus } from '@/shared/constants/HttpStatus';
import { AppError } from '@/shared/errors/AppError';

export class ExpenseAlreadyPaidError extends AppError {
  constructor() {
    super('Esta despesa já está paga.', HttpStatus.CONFLICT, 'EXPENSE_ALREADY_PAID');
  }
}
