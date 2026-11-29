import type { TimeOffAppointment } from '@/modules/team/domain/repositories/TimeOffRepositoryInterface';

export interface PreviewTimeOffDTO {
  fromDate: string;
  toDate?: string;
  allDay: boolean;
  startTime?: string;
  endTime?: string;
  barberIds: string[];
}

export interface TimeOffConflictDTO {
  id: string;
  start: string;
  end: string;
  status: TimeOffAppointment['status'];
  customerName: string;
  barberId: string;
  barberName: string;
}

export interface PreviewTimeOffResponseDTO {
  conflicts: TimeOffConflictDTO[];
  count: number;
}

export function toPreviewTimeOffResponse(conflicts: TimeOffAppointment[], count: number): PreviewTimeOffResponseDTO {
  return {
    conflicts: conflicts.map((appointment) => ({ ...appointment, start: appointment.start.toISOString(), end: appointment.end.toISOString() })),
    count,
  };
}
