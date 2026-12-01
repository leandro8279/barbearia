import { HttpStatus } from '@/shared/constants/HttpStatus';
import { AppError } from '@/shared/errors/AppError';

export class InvalidTeamServiceError extends AppError {
  constructor() {
    super('Um dos serviços selecionados não está disponível.', HttpStatus.UNPROCESSABLE_ENTITY, 'INVALID_TEAM_SERVICE');
  }
}
