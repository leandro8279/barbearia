import type { TimeOffConflictDTO } from '@/modules/team/application/dtos/CreateTimeOffDTO';

import { HttpStatus } from '@/shared/constants/HttpStatus';
import { AppError } from '@/shared/errors/AppError';

export class TimeOffConflictsError extends AppError {
  constructor(conflicts: TimeOffConflictDTO[]) {
    super('Remarque os atendimentos antes de registrar o período.', HttpStatus.CONFLICT, 'TIME_OFF_CONFLICTS', { conflicts });
  }
}
