import { getPublicBarbers } from '@/modules/site/api/barbers';
import { getPublicServiceCatalog } from '@/modules/site/api/services';
import { getPublicUnit } from '@/modules/site/api/unit';

import { formatDate } from '@/shared/lib/format';
import { MobxQuery } from '@/shared/lib/query';
import { BUSINESS_TIME_ZONE } from '@/shared/lib/time';
import { useBookingDraftStore } from '@/shared/stores/booking-draft-store';

import { makeAutoObservable, reaction } from 'mobx';

import type { PublicBarber } from '@/modules/site/api/barbers';
import type { PublicServiceCatalog } from '@/modules/site/api/services';
import type { PublicUnit, UnitHoursRange } from '@/modules/site/api/unit';
type HomePageStoreExclude = 'navigate' | 'catalogQuery' | 'barbersQuery' | 'unitQuery';

const weekdays = [
  { value: 1, label: 'Segunda-feira' },
  { value: 2, label: 'Terça-feira' },
  { value: 3, label: 'Quarta-feira' },
  { value: 4, label: 'Quinta-feira' },
  { value: 5, label: 'Sexta-feira' },
  { value: 6, label: 'Sábado' },
  { value: 0, label: 'Domingo' },
];

const schemaWeekdays: Record<number, string> = {
  0: 'https://schema.org/Sunday',
  1: 'https://schema.org/Monday',
  2: 'https://schema.org/Tuesday',
  3: 'https://schema.org/Wednesday',
  4: 'https://schema.org/Thursday',
  5: 'https://schema.org/Friday',
  6: 'https://schema.org/Saturday',
};

function getRangeEdges(range: UnitHoursRange): { start: string; end: string } {
  return 'start' in range ? range : { start: range[0], end: range[1] };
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

function getBusinessDate(value: Date): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: BUSINESS_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(value);
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? '';
  return `${part('year')}-${part('month')}-${part('day')}`;
}

function toWhatsAppUrl(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  return `https://wa.me/${digits.startsWith('55') ? digits : `55${digits}`}`;
}

function addBarberShopStructuredData(unit: PublicUnit) {
  const address = unit.address?.trim();
  const openingHoursSpecification = (unit.businessHours ?? []).flatMap((day) =>
    (day.ranges ?? []).map((range) => {
      const { start, end } = getRangeEdges(range);
      return {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: schemaWeekdays[Number(day.weekday)],
        opens: start,
        closes: end,
      };
    }),
  );
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'BarberShop',
    name: unit.name?.trim() || 'Barbearia',
    url: window.location.origin,
    ...(address ? { address: { '@type': 'PostalAddress', streetAddress: address, addressCountry: 'BR' } } : {}),
    ...(unit.phone ? { telephone: unit.phone } : {}),
    ...(openingHoursSpecification.length ? { openingHoursSpecification } : {}),
  };
  const current = document.getElementById('barbearia-json-ld');
  const script = current instanceof HTMLScriptElement ? current : document.createElement('script');
  script.id = 'barbearia-json-ld';
  script.type = 'application/ld+json';
  script.textContent = JSON.stringify(schema);
  if (!current) document.head.append(script);
}

export class HomePageStore {
  private readonly navigate: (path: string) => void;
  private readonly catalogQuery = new MobxQuery<PublicServiceCatalog>();
  private readonly barbersQuery = new MobxQuery<PublicBarber[]>();
  private readonly unitQuery = new MobxQuery<PublicUnit | null>();

  constructor(navigate: (path: string) => void) {
    this.navigate = navigate;
    makeAutoObservable<HomePageStore, HomePageStoreExclude>(this, { navigate: false, catalogQuery: false, barbersQuery: false, unitQuery: false }, { autoBind: true });

    // shortcut: reaction is never disposed (store lives as long as the page); the write is idempotent, add dispose() if the store ever outlives it.
    reaction(
      () => this.unit,
      (unit) => {
        if (unit) addBarberShopStructuredData(unit);
      },
      { fireImmediately: true },
    );
  }

  // ---------- Queries (mesmas queryKeys dos hooks públicos, cache compartilhado) ----------
  private get catalog() {
    return this.catalogQuery.query({
      queryKey: ['services', { scope: 'public-catalog', featuredOnly: true }],
      queryFn: () => getPublicServiceCatalog(true),
      staleTime: 5 * 60 * 1000,
    });
  }

  private get barbersResult() {
    return this.barbersQuery.query({
      queryKey: ['barbers', { scope: 'public-site' }],
      queryFn: getPublicBarbers,
      staleTime: 5 * 60 * 1000,
    });
  }

  private get unitResult() {
    return this.unitQuery.query({
      queryKey: ['units', { id: 1 }],
      queryFn: getPublicUnit,
      staleTime: 5 * 60 * 1000,
    });
  }

  // ---------- Serviços ----------
  get isCatalogPending() {
    return this.catalog.isPending;
  }

  get isCatalogError() {
    return this.catalog.isError;
  }

  get isCatalogSuccess() {
    return this.catalog.isSuccess;
  }

  get featuredServices() {
    const prices = new Map(this.catalog.data?.prices.map((item) => [item.serviceId, item]) ?? []);
    return (this.catalog.data?.services ?? [])
      .filter((service) => service.featured)
      .slice(0, 3)
      .map((service) => {
        const price = prices.get(service.id);
        return {
          id: service.id,
          name: service.name,
          description: service.description,
          durationMin: service.durationMin,
          priceCents: price?.price ?? service.price,
          priceCaption: price?.variesByBarber ? 'A partir de' : undefined,
        };
      });
  }

  // ---------- Equipe ----------
  get isBarbersPending() {
    return this.barbersResult.isPending;
  }

  get isBarbersError() {
    return this.barbersResult.isError;
  }

  get isBarbersSuccess() {
    return this.barbersResult.isSuccess;
  }

  get barbers() {
    return (this.barbersResult.data ?? []).slice(0, 3);
  }

  // ---------- Unidade ----------
  private get unit() {
    return this.unitResult.data ?? undefined;
  }

  get isUnitPending() {
    return this.unitResult.isPending;
  }

  get isUnitError() {
    return this.unitResult.isError;
  }

  get unitName() {
    return this.unit?.name?.trim() || 'Barbearia';
  }

  get address() {
    return this.unit?.address?.trim();
  }

  get mapUrl() {
    return this.address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${this.unit?.name ?? ''} ${this.address}`.trim())}` : null;
  }

  get whatsappUrl() {
    const whatsapp = this.unit?.whatsapp?.trim() || this.unit?.phone?.trim();
    return whatsapp ? toWhatsAppUrl(whatsapp) : null;
  }

  get hoursRows() {
    const businessHours = this.unit?.businessHours;
    if (!businessHours?.length) return [];
    return weekdays.map((day) => ({ value: day.value, label: day.label, hours: formatRanges(businessHours.find((item) => Number(item.weekday) === day.value)?.ranges) }));
  }

  // shortcut: "today" is read at compute time, so a tab left open past midnight keeps yesterday's list until the unit data changes.
  get upcomingHolidays() {
    const today = getBusinessDate(new Date());
    return (this.unit?.holidays ?? [])
      .filter((holiday) => holiday.date >= today)
      .sort((left, right) => left.date.localeCompare(right.date))
      .map((holiday) => ({
        date: holiday.date,
        name: holiday.name,
        dateLabel: formatDate(holiday.date, "EEEE, dd 'de' MMMM 'de' yyyy"),
        isClosed: Boolean(holiday.closed || !holiday.ranges?.length),
        hours: formatRanges(holiday.ranges),
      }));
  }

  // ---------- Actions ----------
  refetchCatalog() {
    void this.catalog.refetch();
  }

  refetchBarbers() {
    void this.barbersResult.refetch();
  }

  refetchUnit() {
    void this.unitResult.refetch();
  }

  startBooking(serviceId?: number) {
    const draft = useBookingDraftStore.getState();
    draft.setServiceIds(serviceId !== undefined ? [String(serviceId)] : []);
    draft.setStep('services');
    this.navigate(serviceId ? `/agendar?serviceId=${serviceId}` : '/agendar');
  }

  goTo(path: string) {
    this.navigate(path);
  }
}
