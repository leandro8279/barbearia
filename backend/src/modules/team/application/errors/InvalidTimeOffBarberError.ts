import { HttpStatus } from '@/shared/constants/HttpStatus';
import { AppError } from '@/shared/errors/AppError';

export class InvalidTimeOffBarberError extends AppError {
  constructor() {
    super('Selecione profissionais válidos.', HttpStatus.UNPROCESSABLE_ENTITY, 'INVALID_TIME_OFF_BARBER');
  }
}
