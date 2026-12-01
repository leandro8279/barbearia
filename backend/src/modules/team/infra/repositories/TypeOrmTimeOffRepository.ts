import { ACTIVE_APPOINTMENT_STATUSES } from '@/modules/appointments/domain/entities/Appointment';
import { AppointmentEntity } from '@/modules/appointments/infra/entities/AppointmentEntity';
import { BarberEntity } from '@/modules/catalog/infra/entities/BarberEntity';
import { TimeBlock } from '@/modules/team/domain/entities/TimeBlock';
import { ITimeOffRepository, TimeOffAppointment, TimeOffConflict } from '@/modules/team/domain/repositories/TimeOffRepositoryInterface';
import { TimeOffInterval } from '@/modules/team/domain/services/timeOffSchedule';
import { TimeBlockEntity } from '@/modules/team/infra/entities/TimeBlockEntity';
import { TimeBlockMapper } from '@/modules/team/infra/mappers/TimeBlockMapper';
import { UserEntity } from '@/modules/users/infra/entities/UserEntity';

import { DataSource, In, LessThan, MoreThan } from 'typeorm';

const INSERT_CHUNK = 500;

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

  async findExistingBarberIds(ids: string[]): Promise<string[]> {
    const rows = await this.dataSource.getRepository(BarberEntity).find({ where: { id: In(ids) }, select: { id: true } });

    return rows.map(({ id }) => id);
  }

  async findConflicts(barberIds: string[], intervals: TimeOffInterval[]): Promise<TimeOffConflict[]> {
    const windowStart = new Date(Math.min(...intervals.map(({ start }) => start.getTime())));
    const windowEnd = new Date(Math.max(...intervals.map(({ end }) => end.getTime())));

    const appointments = await this.dataSource.getRepository(AppointmentEntity).find({
      where: {
        barberId: In(barberIds),
        status: In([...ACTIVE_APPOINTMENT_STATUSES]),
        start: LessThan(windowEnd),
        end: MoreThan(windowStart),
      },
      order: { start: 'ASC' },
    });

    const overlapping = appointments.filter((a) => intervals.some((i) => a.start.getTime() < i.end.getTime() && i.start.getTime() < a.end.getTime()));
    if (!overlapping.length) return [];

    const barbers = await this.dataSource.getRepository(BarberEntity).findBy({ id: In(barberIds) });
    const userIds = [...new Set([...overlapping.map((a) => a.customerId), ...barbers.map((b) => b.userId)])];
    const users = await this.dataSource.getRepository(UserEntity).find({ where: { id: In(userIds) }, select: { id: true, name: true } });

    const nameByUserId = new Map(users.map((user) => [user.id, user.name]));
    const userIdByBarberId = new Map(barbers.map((barber) => [barber.id, barber.userId]));

    return overlapping.map((a) => ({
      id: a.id,
      start: a.start,
      end: a.end,
      status: a.status,
      customerName: nameByUserId.get(a.customerId) || 'Cliente',
      barberId: a.barberId,
      barberName: nameByUserId.get(userIdByBarberId.get(a.barberId) ?? '') || 'Profissional',
    }));
  }

  async createMany(blocks: TimeBlock[]): Promise<void> {
    const rows = blocks.map(TimeBlockMapper.toPersistence);

    await this.dataSource.transaction(async (manager) => {
      for (let i = 0; i < rows.length; i += INSERT_CHUNK) {
        await manager.insert(TimeBlockEntity, rows.slice(i, i + INSERT_CHUNK));
      }
    });
  }
}
