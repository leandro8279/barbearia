import { HttpStatus } from '@/shared/constants/HttpStatus';
import { AppError } from '@/shared/errors/AppError';

export class TeamScheduleOutsideBusinessHoursError extends AppError {
  constructor() {
    super('A escala precisa ficar dentro do horário de funcionamento.', HttpStatus.UNPROCESSABLE_ENTITY, 'TEAM_SCHEDULE_OUTSIDE_BUSINESS_HOURS');
  }
}
