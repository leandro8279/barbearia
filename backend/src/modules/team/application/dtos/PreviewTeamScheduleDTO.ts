import type { TimeOffConflictDTO } from '@/modules/team/application/dtos/PreviewTimeOffDTO';
import type { TimeOffAppointment } from '@/modules/team/domain/repositories/TimeOffRepositoryInterface';
import type { ScheduleDay } from '@/modules/team/domain/services/teamSchedule';

export interface PreviewTeamScheduleDTO {
  barberId: string;
  days: ScheduleDay[];
}

export interface PreviewTeamScheduleResponseDTO {
  days: ScheduleDay[];
  impactedAppointments: TimeOffConflictDTO[];
}

export function toPreviewTeamScheduleResponse(days: ScheduleDay[], impacted: TimeOffAppointment[]): PreviewTeamScheduleResponseDTO {
  return {
    days,
    impactedAppointments: impacted.map((appointment) => ({
      ...appointment,
      start: appointment.start.toISOString(),
      end: appointment.end.toISOString(),
    })),
  };
}
