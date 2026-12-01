import { ITeamScheduleRepository, WeekdaySchedule } from '@/modules/team/domain/repositories/TeamScheduleRepositoryInterface';
import { ScheduleEntity } from '@/modules/team/infra/entities/ScheduleEntity';

import { DataSource, Repository } from 'typeorm';

export class TypeOrmTeamScheduleRepository implements ITeamScheduleRepository {
  private readonly repository: Repository<ScheduleEntity>;

  constructor(dataSource: DataSource) {
    this.repository = dataSource.getRepository(ScheduleEntity);
  }

  async findByBarber(barberId: string): Promise<WeekdaySchedule[]> {
    const rows = await this.repository.findBy({ barberId });

    return rows.map(({ weekday, ranges, breaks }) => ({ weekday, ranges, breaks }));
  }
}
