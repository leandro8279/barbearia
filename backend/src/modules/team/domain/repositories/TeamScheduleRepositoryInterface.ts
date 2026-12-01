import type { TimeRange } from '@/modules/settings/domain/entities/Unit';
import { TeamScheduleDay } from '@/modules/team/domain/entities/TeamScheduleDay';

export interface WeekdaySchedule {
  weekday: number;
  ranges: TimeRange[];
  breaks: TimeRange[];
}

export interface ITeamScheduleRepository {
  findByBarber(barberId: string): Promise<WeekdaySchedule[]>;
  replaceForBarber(barberId: string, days: TeamScheduleDay[]): Promise<void>;
}
