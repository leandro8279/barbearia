import type { TimeOffConflictDTO } from '@/modules/team/application/dtos/PreviewTimeOffDTO';
import type { TeamScheduleDay } from '@/modules/team/domain/entities/TeamSchedule';

export interface SaveTeamScheduleDTO {
  barberId: string;
  days: TeamScheduleDay[];
  confirmAffected: boolean;
  actorId: string;
}

export interface SaveTeamScheduleResponseDTO {
  days: Array<TeamScheduleDay & { barberId: string }>;
  impactedAppointments: TimeOffConflictDTO[];
}
