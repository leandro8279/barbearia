import type { AppointmentStatus } from '@/modules/appointments/domain/entities/Appointment';

export interface TimeOffAppointment {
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
}
