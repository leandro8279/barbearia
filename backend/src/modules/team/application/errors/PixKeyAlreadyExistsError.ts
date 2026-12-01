import { HttpStatus } from '@/shared/constants/HttpStatus';
import { AppError } from '@/shared/errors/AppError';

export class PixKeyAlreadyExistsError extends AppError {
  constructor() {
    super('Esta chave Pix já está vinculada a outro profissional.', HttpStatus.CONFLICT, 'PIX_KEY_ALREADY_EXISTS');
  }
}
