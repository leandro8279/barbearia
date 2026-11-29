import { ACTIVE_APPOINTMENT_STATUSES } from '@/modules/appointments/domain/entities/Appointment';
import { AppointmentEntity } from '@/modules/appointments/infra/entities/AppointmentEntity';
import { BarberEntity } from '@/modules/catalog/infra/entities/BarberEntity';
import { ITimeOffRepository, TimeOffAppointment } from '@/modules/team/domain/repositories/TimeOffRepositoryInterface';
import { UserEntity } from '@/modules/users/infra/entities/UserEntity';

import { DataSource, In, LessThan, MoreThan } from 'typeorm';

export class TypeOrmTimeOffRepository implements ITimeOffRepository {
  constructor(private readonly dataSource: DataSource) {}

  countBarbers(ids: string[]): Promise<number> {
    return this.dataSource.getRepository(BarberEntity).countBy({ id: In(ids) });
  }

  async findActiveAppointments(barberIds: string[], from: Date, to: Date): Promise<TimeOffAppointment[]> {
    const appointments = await this.dataSource.getRepository(AppointmentEntity).find({
      where: { status: In([...ACTIVE_APPOINTMENT_STATUSES]), barberId: In(barberIds), start: LessThan(to), end: MoreThan(from) },
    });
    if (!appointments.length) return [];

    const barbers = await this.dataSource.getRepository(BarberEntity).findBy({ id: In(barberIds) });
    const userIds = [...new Set([...appointments.map((a) => a.customerId), ...barbers.map((b) => b.userId)])];
    const users = await this.dataSource.getRepository(UserEntity).find({ where: { id: In(userIds) }, select: { id: true, name: true } });

    const nameByUserId = new Map(users.map((user) => [user.id, user.name]));
    const userIdByBarberId = new Map(barbers.map((barber) => [barber.id, barber.userId]));

    return appointments.map((appointment) => ({
      id: appointment.id,
      start: appointment.start,
      end: appointment.end,
      status: appointment.status,
      customerName: nameByUserId.get(appointment.customerId) || 'Cliente',
      barberId: appointment.barberId,
      barberName: nameByUserId.get(userIdByBarberId.get(appointment.barberId) ?? '') || 'Profissional',
    }));
  }
}
