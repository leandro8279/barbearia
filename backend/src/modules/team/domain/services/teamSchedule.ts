import type { BusinessHour, TimeRange } from '@/modules/settings/domain/entities/Unit';
import {
  AppointmentWindow,
  isOutsideSchedule,
  localDateString,
  localMinutes,
  timeToMinutes,
} from '@/modules/settings/domain/services/businessSchedule';
import { TeamScheduleDay } from '@/modules/team/domain/entities/TeamScheduleDay';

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

export const byStart = (a: TimeRange, b: TimeRange): number => timeToMinutes(a.start) - timeToMinutes(b.start);

export const isWithin = (inner: TimeRange, outer: TimeRange): boolean =>
  timeToMinutes(inner.start) >= timeToMinutes(outer.start) && timeToMinutes(inner.end) <= timeToMinutes(outer.end);

export function normalizeTeamSchedule(days: TeamScheduleDay[]): TeamScheduleDay[] {
  return days
    .map(({ weekday, ranges, breaks }) => ({ weekday, ranges: [...ranges].sort(byStart), breaks: [...breaks].sort(byStart) }))
    .sort((a, b) => a.weekday - b.weekday);
}

export function exceedsBusinessHours(days: TeamScheduleDay[], businessHours: BusinessHour[]): boolean {
  return days.some(({ weekday, ranges }) => {
    const opening = businessHours.find((hour) => hour.weekday === weekday)?.ranges ?? [];

    return ranges.some((range) => !opening.some((open) => isWithin(range, open)));
  });
}

export function isOutsideTeamSchedule(days: TeamScheduleDay[], { start, end }: { start: Date; end: Date }): boolean {
  const date = localDateString(start);
  const weekday = new Date(`${date}T12:00:00.000Z`).getUTCDay();
  const day = days.find((item) => item.weekday === weekday);
  if (!day || date !== localDateString(end)) return true;

  const from = localMinutes(start);
  const to = localMinutes(end);
  const fits = day.ranges.some((range) => from >= timeToMinutes(range.start) && to <= timeToMinutes(range.end));
  const hitsBreak = day.breaks.some((pause) => from < timeToMinutes(pause.end) && to > timeToMinutes(pause.start));

  return !fits || hitsBreak;
}
