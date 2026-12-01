import type { TimeRange } from '@/modules/settings/domain/entities/Unit';

export interface WeekdaySchedule {
  weekday: number;
  ranges: TimeRange[];
  breaks: TimeRange[];
}

export interface ITeamScheduleRepository {
  findByBarber(barberId: string): Promise<WeekdaySchedule[]>;
}
