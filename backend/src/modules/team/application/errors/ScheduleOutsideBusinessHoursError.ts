import { HttpStatus } from '@/shared/constants/HttpStatus';
import { AppError } from '@/shared/errors/AppError';

export class ScheduleOutsideBusinessHoursError extends AppError {
  constructor() {
    super('A escala precisa ficar dentro do horário de funcionamento.', HttpStatus.UNPROCESSABLE_ENTITY, 'SCHEDULE_OUTSIDE_BUSINESS_HOURS');
  }
}
