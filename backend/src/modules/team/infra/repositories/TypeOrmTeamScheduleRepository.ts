import { TeamScheduleDay } from '@/modules/team/domain/entities/TeamScheduleDay';
import { ITeamScheduleRepository, WeekdaySchedule } from '@/modules/team/domain/repositories/TeamScheduleRepositoryInterface';
import { BarberScheduleEntity } from '@/modules/team/infra/entities/BarberScheduleEntity';
import { ScheduleEntity } from '@/modules/team/infra/entities/ScheduleEntity';

import { DataSource, Repository } from 'typeorm';

export class TypeOrmTeamScheduleRepository implements ITeamScheduleRepository {
  private readonly repository: Repository<ScheduleEntity>;

  constructor(private readonly dataSource: DataSource) {
    this.repository = this.dataSource.getRepository(ScheduleEntity);
  }

  async findByBarber(barberId: string): Promise<WeekdaySchedule[]> {
    const rows = await this.repository.findBy({ barberId });

    return rows.map(({ weekday, ranges, breaks }) => ({ weekday, ranges, breaks }));
  }

  async replaceForBarber(barberId: string, days: TeamScheduleDay[]): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      await manager.delete(BarberScheduleEntity, { barberId });
      await manager.insert(
        BarberScheduleEntity,
        days.map((day) => ({ barberId, ...day })),
      );
    });
  }
}
