import type { AppointmentStatus } from '@/modules/appointments/domain/entities/Appointment';
import type { TimeBlock, TimeBlockType, TimeOffReason } from '@/modules/team/domain/entities/TimeBlock';
import type { TimeOffConflict } from '@/modules/team/domain/repositories/TimeOffRepositoryInterface';

export interface CreateTimeOffDTO {
  fromDate: string;
  toDate?: string;
  allDay: boolean;
  startTime?: string;
  endTime?: string;
  barberIds: string[];
  reason: TimeOffReason;
  actorId: string;
}

export interface TimeBlockResponseDTO {
  id: string;
  barberId: string;
  start: string;
  end: string;
  type: TimeBlockType;
  reason: string;
}

export interface TimeOffConflictDTO {
  id: string;
  start: string;
  end: string;
  status: AppointmentStatus;
  customerName: string;
  barberId: string;
  barberName: string;
}

export interface CreateTimeOffResponseDTO {
  items: TimeBlockResponseDTO[];
  conflicts: TimeOffConflictDTO[];
}

export const toTimeOffConflict = (c: TimeOffConflict): TimeOffConflictDTO => ({
  id: c.id,
  start: c.start.toISOString(),
  end: c.end.toISOString(),
  status: c.status,
  customerName: c.customerName,
  barberId: c.barberId,
  barberName: c.barberName,
});

export const toTimeBlockResponse = (block: TimeBlock): TimeBlockResponseDTO => ({
  id: block.id,
  barberId: block.barberId,
  start: block.start.toISOString(),
  end: block.end.toISOString(),
  type: block.type,
  reason: block.reason,
});
