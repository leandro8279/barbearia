import type { Barber } from '@/modules/catalog/domain/entities/Barber';
import type { BusinessHour, TimeRange } from '@/modules/settings/domain/entities/Unit';
import type { WeekdaySchedule } from '@/modules/team/domain/repositories/TeamScheduleRepositoryInterface';

export interface GetTeamScheduleDTO {
  id: string;
}

export interface TeamScheduleDayDTO {
  weekday: number;
  ranges: TimeRange[];
  breaks: TimeRange[];
  businessHours: TimeRange[];
}

export interface GetTeamScheduleResponseDTO {
  barber: { id: string; name: string };
  days: TeamScheduleDayDTO[];
}

export function toGetTeamScheduleResponse(barber: Barber, schedules: WeekdaySchedule[], businessHours: BusinessHour[]): GetTeamScheduleResponseDTO {
  return {
    barber: { id: barber.id, name: barber.name },
    days: Array.from({ length: 7 }, (_, weekday) => {
      const current = schedules.find((item) => item.weekday === weekday);

      return {
        weekday,
        ranges: current?.ranges ?? [],
        breaks: current?.breaks ?? [],
        businessHours: businessHours.find((item) => item.weekday === weekday)?.ranges ?? [],
      };
    }),
  };
}
