import { getPublicUnit, PublicUnit, UnitHoursRange } from '@/modules/site/api/unit';

import { HttpError } from '@/shared/lib/http';
import { MobxQuery } from '@/shared/lib/query';
import { BUSINESS_TIME_ZONE } from '@/shared/lib/time';

import { createAtom, makeAutoObservable } from 'mobx';

const weekDays = [
  { weekday: 1, label: 'Segunda-feira' },
  { weekday: 2, label: 'Terça-feira' },
  { weekday: 3, label: 'Quarta-feira' },
  { weekday: 4, label: 'Quinta-feira' },
  { weekday: 5, label: 'Sexta-feira' },
  { weekday: 6, label: 'Sábado' },
  { weekday: 0, label: 'Domingo' },
];

interface SaoPauloClock {
  date: string;
  weekday: number;
  minuteOfDay: number;
}

function getSaoPauloClock(value: Date): SaoPauloClock {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: BUSINESS_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(value);
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? '';
  const weekdays: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

  return { date: `${part('year')}-${part('month')}-${part('day')}`, weekday: weekdays[part('weekday')] ?? 0, minuteOfDay: Number(part('hour')) * 60 + Number(part('minute')) };
}

function getRangeEdges(range: UnitHoursRange): { start: string; end: string } {
  return 'start' in range ? range : { start: range[0], end: range[1] };
}

function parseMinutes(value: string): number | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

function formatRanges(ranges?: UnitHoursRange[]): string {
  if (!ranges?.length) return 'Fechado';
  return ranges
    .map((range) => {
      const { start, end } = getRangeEdges(range);
      return `${start}–${end}`;
    })
    .join(' · ');
}

function getHoursForDay(unit: PublicUnit, weekday: number, date: string, isToday: boolean): string {
  const holiday = isToday ? unit.holidays?.find((item) => item.date === date) : undefined;
  if (holiday?.closed) return holiday.name ? `Fechado · ${holiday.name}` : 'Fechado';
  if (holiday && holiday.ranges !== undefined) {
    const specialHours = formatRanges(holiday.ranges);
    if (specialHours === 'Fechado') return holiday.name ? `Fechado · ${holiday.name}` : specialHours;
    return holiday.name ? `${specialHours} · ${holiday.name}` : specialHours;
  }

  return formatRanges(unit.businessHours?.find((item) => Number(item.weekday) === weekday)?.ranges);
}

function isOpenAt(unit: PublicUnit, clock: SaoPauloClock): boolean {
  const holiday = unit.holidays?.find((item) => item.date === clock.date);
  if (holiday?.closed) return false;
  const ranges = holiday && holiday.ranges !== undefined ? holiday.ranges : unit.businessHours?.find((item) => Number(item.weekday) === clock.weekday)?.ranges;

  return Boolean(
    ranges?.some((range) => {
      const { start, end } = getRangeEdges(range);
      const startMinutes = parseMinutes(start);
      const endMinutes = parseMinutes(end);
      return startMinutes !== null && endMinutes !== null && clock.minuteOfDay >= startMinutes && clock.minuteOfDay < endMinutes;
    }),
  );
}

function toBrazilianPhoneHref(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  return `tel:+${digits.startsWith('55') ? digits : `55${digits}`}`;
}

function toWhatsAppUrl(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  return `https://wa.me/${digits.startsWith('55') ? digits : `55${digits}`}`;
}

type ContactPageStoreExclude = 'unitQuery' | 'clockAtom' | 'timer';

export class ContactPageStore {
  private timer?: ReturnType<typeof setInterval>;
  // Liga o intervalo só enquanto algum Observer lê o relógio; desliga sozinho ao desmontar.
  private readonly clockAtom = createAtom(
    'contact-clock',
    () => {
      this.timer = setInterval(() => this.clockAtom.reportChanged(), 60_000);
    },
    () => clearInterval(this.timer),
  );
  private readonly unitQuery = new MobxQuery<PublicUnit | null>();

  constructor() {
    makeAutoObservable<ContactPageStore, ContactPageStoreExclude>(this, { unitQuery: false, clockAtom: false, timer: false }, { autoBind: true });
  }

  // ---------- Query ----------
  private get result() {
    return this.unitQuery.query({ queryKey: ['units', { id: 1 }], queryFn: getPublicUnit, staleTime: 5 * 60 * 1000 });
  }

  // ---------- Estados ----------
  get unit() {
    return this.result.data ?? undefined;
  }

  get isPending() {
    return this.result.isPending;
  }

  private get isNotFound() {
    const error = this.result.error;
    return error instanceof HttpError && error.status === 404;
  }

  get showError() {
    return this.result.isError && !this.isNotFound;
  }

  get showEmpty() {
    return this.isNotFound || !this.unit;
  }

  get showSuccess() {
    return !this.isNotFound || this.unit;
  }

  // ---------- Relógio ----------
  private get clock() {
    this.clockAtom.reportObserved();
    return this.unit ? getSaoPauloClock(new Date()) : null;
  }

  get openNow() {
    return this.unit && this.clock ? isOpenAt(this.unit, this.clock) : false;
  }

  get weekRows() {
    const unit = this.unit;
    const clock = this.clock;
    if (!unit) return [];
    return weekDays.map((day) => {
      const isToday = clock?.weekday === day.weekday;
      return { weekday: day.weekday, label: day.label, isToday, hours: getHoursForDay(unit, day.weekday, clock?.date ?? '', isToday) };
    });
  }

  // ---------- Dados derivados ----------
  get unitName() {
    return this.unit?.name || 'Barbearia';
  }

  get address() {
    return this.unit?.address?.trim();
  }

  get phone() {
    return this.unit?.phone?.trim();
  }

  get whatsapp() {
    return this.unit?.whatsapp?.trim() || this.phone;
  }

  get phoneHref() {
    return this.phone ? toBrazilianPhoneHref(this.phone) : null;
  }

  get whatsappUrl() {
    return this.whatsapp ? toWhatsAppUrl(this.whatsapp) : null;
  }

  get mapsUrl() {
    return this.address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${this.unit?.name ?? ''} ${this.address}`.trim())}` : null;
  }

  get amenities() {
    return this.unit?.amenities ?? [];
  }

  // ---------- Actions ----------
  refetch() {
    void this.result.refetch();
  }
}
