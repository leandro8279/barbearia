import { PreviewTimeOffDTO, PreviewTimeOffResponseDTO, toPreviewTimeOffResponse } from '@/modules/team/application/dtos/PreviewTimeOffDTO';
import { InvalidTimeOffBarbersError } from '@/modules/team/application/errors/InvalidTimeOffBarbersError';
import { ITimeOffRepository } from '@/modules/team/domain/repositories/TimeOffRepositoryInterface';
import { buildTimeOffIntervals, overlaps } from '@/modules/team/domain/services/timeOffIntervals';

import { Either, left, right } from '@/shared/core/Either';
import { IUseCase } from '@/shared/interfaces/UseCaseInterface';

export type PreviewTimeOffOutput = Either<InvalidTimeOffBarbersError, PreviewTimeOffResponseDTO>;

export class PreviewTimeOffUseCase implements IUseCase<PreviewTimeOffDTO, PreviewTimeOffOutput> {
  constructor(private readonly timeOffRepository: ITimeOffRepository) {}

  async execute({ barberIds: requestedIds, toDate, ...input }: PreviewTimeOffDTO): Promise<PreviewTimeOffOutput> {
    const barberIds = [...new Set(requestedIds)];
    if ((await this.timeOffRepository.countBarbers(barberIds)) !== barberIds.length) return left(new InvalidTimeOffBarbersError());

    const intervals = buildTimeOffIntervals({ ...input, toDate: toDate ?? input.fromDate });
    const candidates = await this.timeOffRepository.findActiveAppointments(barberIds, intervals[0].start, intervals[intervals.length - 1].end);

    const conflicts = candidates
      .filter((appointment) => intervals.some((interval) => overlaps(appointment, interval)))
      .sort((a, b) => a.start.getTime() - b.start.getTime());

    return right(toPreviewTimeOffResponse(conflicts, intervals.length * barberIds.length));
  }
}
