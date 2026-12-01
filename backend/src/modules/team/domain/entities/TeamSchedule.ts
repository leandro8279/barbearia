import type { TimeRange } from '@/modules/settings/domain/entities/Unit';

export interface TeamScheduleDay {
  weekday: number;
  ranges: TimeRange[];
  breaks: TimeRange[];
}
