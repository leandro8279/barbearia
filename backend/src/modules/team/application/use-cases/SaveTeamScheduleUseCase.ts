import { ScheduleImpactsAppointmentsError } from '@/modules/settings/application/errors/ScheduleImpactsAppointmentsError';
import { IUnitRepository } from '@/modules/settings/domain/repositories/UnitRepositoryInterface';
import { SaveTeamScheduleDTO, SaveTeamScheduleResponseDTO } from '@/modules/team/application/dtos/SaveTeamScheduleDTO';
import { TeamScheduleOutsideBusinessHoursError } from '@/modules/team/application/errors/TeamScheduleOutsideBusinessHoursError';
import { ITeamScheduleRepository } from '@/modules/team/domain/repositories/TeamScheduleRepositoryInterface';
import { ITimeOffRepository } from '@/modules/team/domain/repositories/TimeOffRepositoryInterface';
import { exceedsBusinessHours, isOutsideTeamSchedule, normalizeTeamSchedule } from '@/modules/team/domain/services/teamSchedule';

import { Either, left, right } from '@/shared/core/Either';
import { NotFoundError } from '@/shared/errors/NotFoundError';
import { IUseCase } from '@/shared/interfaces/UseCaseInterface';
import { IAuditLogger } from '@/shared/providers/audit/AuditLoggerInterface';

export type SaveTeamScheduleError = NotFoundError | TeamScheduleOutsideBusinessHoursError | ScheduleImpactsAppointmentsError;
export type SaveTeamScheduleOutput = Either<SaveTeamScheduleError, SaveTeamScheduleResponseDTO>;

const FAR_FUTURE = new Date('9999-12-31T23:59:59.999Z');

export class SaveTeamScheduleUseCase implements IUseCase<SaveTeamScheduleDTO, SaveTeamScheduleOutput> {
  constructor(
    private readonly timeOffRepository: ITimeOffRepository,
    private readonly unitRepository: IUnitRepository,
    private readonly teamScheduleRepository: ITeamScheduleRepository,
    private readonly auditLogger: IAuditLogger,
  ) {}

  async execute({ barberId, days: requested, confirmAffected, actorId }: SaveTeamScheduleDTO): Promise<SaveTeamScheduleOutput> {
    if ((await this.timeOffRepository.countBarbers([barberId])) === 0) return left(new NotFoundError('Profissional'));

    const unit = await this.unitRepository.findPrimary();
    if (!unit) return left(new NotFoundError('Unidade'));

    const days = normalizeTeamSchedule(requested);
    if (exceedsBusinessHours(days, unit.businessHours)) return left(new TeamScheduleOutsideBusinessHoursError());

    const now = new Date();
    const impactedAppointments = (await this.timeOffRepository.findActiveAppointments([barberId], now, FAR_FUTURE))
      .filter((appointment) => appointment.start > now && isOutsideTeamSchedule(days, appointment))
      .sort((a, b) => a.start.getTime() - b.start.getTime())
      .map((appointment) => ({ ...appointment, start: appointment.start.toISOString(), end: appointment.end.toISOString() }));

    if (impactedAppointments.length && !confirmAffected) return left(new ScheduleImpactsAppointmentsError(impactedAppointments));

    await this.teamScheduleRepository.replaceForBarber(barberId, days);

    await this.auditLogger.log({
      actorId,
      action: 'team.schedule.update',
      entity: 'schedules',
      entityId: barberId,
      details: { impactedAppointmentIds: impactedAppointments.map((appointment) => appointment.id) },
    });

    return right({ days: days.map((day) => ({ barberId, ...day })), impactedAppointments });
  }
}
