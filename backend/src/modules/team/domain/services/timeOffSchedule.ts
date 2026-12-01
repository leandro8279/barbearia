export interface TimeOffInterval {
  start: Date;
  end: Date;
}

const at = (date: string, time: string) => new Date(`${date}T${time}:00-03:00`);

const addDays = (date: string, days: number): string => {
  const value = new Date(`${date}T12:00:00.000Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
};

export const daysBetween = (from: string, to: string): number =>
  Math.round((Date.parse(`${to}T12:00:00.000Z`) - Date.parse(`${from}T12:00:00.000Z`)) / 86_400_000) + 1;

export function buildTimeOffIntervals(input: {
  fromDate: string;
  toDate?: string;
  allDay: boolean;
  startTime?: string;
  endTime?: string;
}): TimeOffInterval[] {
  const { fromDate, toDate = fromDate, allDay, startTime = '00:00', endTime = '00:00' } = input;

  return Array.from({ length: daysBetween(fromDate, toDate) }, (_, offset) => {
    const date = addDays(fromDate, offset);

    return allDay ? { start: at(date, '00:00'), end: at(addDays(date, 1), '00:00') } : { start: at(date, startTime), end: at(date, endTime) };
  });
}
