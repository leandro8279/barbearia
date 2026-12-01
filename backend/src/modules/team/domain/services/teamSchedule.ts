import type { BusinessHour, TimeRange } from '@/modules/settings/domain/entities/Unit';
import {
  AppointmentWindow,
  isOutsideSchedule,
  localDateString,
  localMinutes,
  timeToMinutes,
} from '@/modules/settings/domain/services/businessSchedule';

export interface ScheduleDay {
  weekday: number;
  ranges: TimeRange[];
  breaks: TimeRange[];
}

export function fitsBusinessHours(day: ScheduleDay, businessHours: BusinessHour[]): boolean {
  const opening = businessHours.find((hour) => hour.weekday === day.weekday)?.ranges ?? [];

  return day.ranges.every((range) =>
    opening.some((open) => timeToMinutes(range.start) >= timeToMinutes(open.start) && timeToMinutes(range.end) <= timeToMinutes(open.end)),
  );
}

export function isImpacted(days: ScheduleDay[], appointment: AppointmentWindow): boolean {
  if (isOutsideSchedule({ businessHours: days, holidays: [] }, appointment)) return true;

  const weekday = new Date(`${localDateString(appointment.start)}T12:00:00.000Z`).getUTCDay();
  const start = localMinutes(appointment.start);
  const end = localMinutes(appointment.end);

  return Boolean(
    days.find((day) => day.weekday === weekday)?.breaks.some((pause) => start < timeToMinutes(pause.end) && end > timeToMinutes(pause.start)),
  );
}
