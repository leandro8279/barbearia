import { AppointmentStatus } from '@/modules/appointments/domain/entities/Appointment';
import { TimeBlock } from '@/modules/team/domain/entities/TimeBlock';
import { TimeOffInterval } from '@/modules/team/domain/services/timeOffSchedule';

export interface TimeOffAppointment {
  id: string;
  start: Date;
  end: Date;
  status: AppointmentStatus;
  customerName: string;
  barberId: string;
  barberName: string;
}

export interface TimeOffConflict {
  id: string;
  start: Date;
  end: Date;
  status: AppointmentStatus;
  customerName: string;
  barberId: string;
  barberName: string;
}

export interface ITimeOffRepository {
  countBarbers(ids: string[]): Promise<number>;
  findActiveAppointments(barberIds: string[], from: Date, to: Date): Promise<TimeOffAppointment[]>;
  findExistingBarberIds(ids: string[]): Promise<string[]>;
  findConflicts(barberIds: string[], intervals: TimeOffInterval[]): Promise<TimeOffConflict[]>;
  createMany(blocks: TimeBlock[]): Promise<void>;
}
