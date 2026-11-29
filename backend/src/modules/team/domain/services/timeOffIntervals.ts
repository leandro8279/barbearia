export interface Interval {
  start: Date;
  end: Date;
}

const DAY_MS = 86_400_000;
const MINUTE_MS = 60_000;

const toMinutes = (time = '00:00'): number => {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
};

/** Dias inclusivos entre duas datas AAAA-MM-DD. */
export const daysBetween = (fromDate: string, toDate: string): number => Math.round((Date.parse(toDate) - Date.parse(fromDate)) / DAY_MS) + 1;

export const overlaps = (a: Interval, b: Interval): boolean => a.start < b.end && b.start < a.end;

// shortcut: offset fixo -03:00 (igual ao resto do projeto), trocar se o Brasil voltar ao horário de verão.
export function buildTimeOffIntervals(input: {
  fromDate: string;
  toDate: string;
  allDay: boolean;
  startTime?: string;
  endTime?: string;
}): Interval[] {
  const first = Date.parse(`${input.fromDate}T00:00:00.000-03:00`);

  return Array.from({ length: daysBetween(input.fromDate, input.toDate) }, (_, offset) => {
    const day = first + offset * DAY_MS;

    return {
      start: new Date(day + (input.allDay ? 0 : toMinutes(input.startTime)) * MINUTE_MS),
      end: new Date(day + (input.allDay ? 1440 : toMinutes(input.endTime)) * MINUTE_MS),
    };
  });
}
