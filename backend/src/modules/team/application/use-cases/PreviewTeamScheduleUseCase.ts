import type { TimeRange } from '@/modules/settings/domain/entities/Unit';
import { IUnitRepository } from '@/modules/settings/domain/repositories/UnitRepositoryInterface';
import { timeToMinutes } from '@/modules/settings/domain/services/businessSchedule';
import {
  PreviewTeamScheduleDTO,
  PreviewTeamScheduleResponseDTO,
  toPreviewTeamScheduleResponse,
} from '@/modules/team/application/dtos/PreviewTeamScheduleDTO';
import { ScheduleOutsideBusinessHoursError } from '@/modules/team/application/errors/ScheduleOutsideBusinessHoursError';
import { ITimeOffRepository } from '@/modules/team/domain/repositories/TimeOffRepositoryInterface';
import { fitsBusinessHours, isImpacted } from '@/modules/team/domain/services/teamSchedule';

import { Either, left, right } from '@/shared/core/Either';
import { NotFoundError } from '@/shared/errors/NotFoundError';
import { IUseCase } from '@/shared/interfaces/UseCaseInterface';

export type PreviewTeamScheduleOutput = Either<NotFoundError | ScheduleOutsideBusinessHoursError, PreviewTeamScheduleResponseDTO>;

const FAR_FUTURE = new Date('9999-12-31T23:59:59.999Z');
const byStart = (a: TimeRange, b: TimeRange) => timeToMinutes(a.start) - timeToMinutes(b.start);

export class PreviewTeamScheduleUseCase implements IUseCase<PreviewTeamScheduleDTO, PreviewTeamScheduleOutput> {
  constructor(
    private readonly timeOffRepository: ITimeOffRepository,
    private readonly unitRepository: IUnitRepository,
  ) {}

  async execute({ barberId, days: input }: PreviewTeamScheduleDTO): Promise<PreviewTeamScheduleOutput> {
    if (!(await this.timeOffRepository.countBarbers([barberId]))) return left(new NotFoundError('Profissional'));

    const unit = await this.unitRepository.findPrimary();
    if (!unit) return left(new NotFoundError('Unidade'));

    const days = input
      .map(({ weekday, ranges, breaks }) => ({ weekday, ranges: [...ranges].sort(byStart), breaks: [...breaks].sort(byStart) }))
      .sort((a, b) => a.weekday - b.weekday);

    const hours = unit.businessHours;
    if (!days.every((day) => fitsBusinessHours(day, hours))) return left(new ScheduleOutsideBusinessHoursError());

    const now = new Date();
    const upcoming = await this.timeOffRepository.findActiveAppointments([barberId], now, FAR_FUTURE);
    const impacted = upcoming
      .filter((appointment) => appointment.start > now && isImpacted(days, appointment))
      .sort((a, b) => a.start.getTime() - b.start.getTime());

    return right(toPreviewTeamScheduleResponse(days, impacted));
  }
}
