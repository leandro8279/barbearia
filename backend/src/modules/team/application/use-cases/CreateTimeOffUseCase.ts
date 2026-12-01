import { CreateTimeOffDTO, CreateTimeOffResponseDTO, toTimeBlockResponse, toTimeOffConflict } from '@/modules/team/application/dtos/CreateTimeOffDTO';
import { InvalidTimeOffBarberError } from '@/modules/team/application/errors/InvalidTimeOffBarberError';
import { TimeOffConflictsError } from '@/modules/team/application/errors/TimeOffConflictsError';
import { TimeBlock } from '@/modules/team/domain/entities/TimeBlock';
import { ITimeOffRepository } from '@/modules/team/domain/repositories/TimeOffRepositoryInterface';
import { buildTimeOffIntervals } from '@/modules/team/domain/services/timeOffSchedule';

import { Either, left, right } from '@/shared/core/Either';
import { IUseCase } from '@/shared/interfaces/UseCaseInterface';
import { IAuditLogger } from '@/shared/providers/audit/AuditLoggerInterface';

export type CreateTimeOffOutput = Either<InvalidTimeOffBarberError | TimeOffConflictsError, CreateTimeOffResponseDTO>;

export class CreateTimeOffUseCase implements IUseCase<CreateTimeOffDTO, CreateTimeOffOutput> {
  constructor(
    private readonly timeOffRepository: ITimeOffRepository,
    private readonly auditLogger: IAuditLogger,
  ) {}

  async execute({ actorId, barberIds: requested, reason, ...period }: CreateTimeOffDTO): Promise<CreateTimeOffOutput> {
    const barberIds = [...new Set(requested)];

    const existing = await this.timeOffRepository.findExistingBarberIds(barberIds);
    if (existing.length !== barberIds.length) return left(new InvalidTimeOffBarberError());

    const intervals = buildTimeOffIntervals(period);

    const conflicts = await this.timeOffRepository.findConflicts(barberIds, intervals);
    if (conflicts.length) return left(new TimeOffConflictsError(conflicts.map(toTimeOffConflict)));

    const blocks = intervals.flatMap((interval) => barberIds.map((barberId) => TimeBlock.create({ barberId, ...interval, type: 'timeoff', reason })));
    await this.timeOffRepository.createMany(blocks);

    await this.auditLogger.log({
      actorId,
      action: 'timeBlocks.timeoff.create',
      entity: 'time_blocks',
      entityId: blocks[0]?.id,
      details: { count: blocks.length, barberIds, reason },
    });

    return right({ items: blocks.map(toTimeBlockResponse), conflicts: [] });
  }
}
