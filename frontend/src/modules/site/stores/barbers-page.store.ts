import { getBarberNextAvailability, getPublicBarbers } from '@/modules/site/api/barbers';

import { MobxQuery } from '@/shared/lib/query';
import { BUSINESS_TIME_ZONE } from '@/shared/lib/time';
import { useBookingDraftStore } from '@/shared/stores/booking-draft-store';

import { makeAutoObservable } from 'mobx';

import type { NextAvailabilityResponse, PublicBarber } from '@/modules/site/api/barbers';
const ALL = 'Todas';

function getAvailabilityText(start: string | null | undefined): string {
  if (!start) return 'Sem horários nos próximos dias';

  const date = new Date(start);
  if (Number.isNaN(date.getTime())) return 'Horários indisponíveis no momento';

  const localDate = (value: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: BUSINESS_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(value);
  if (localDate(date) === localDate(new Date())) {
    const time = new Intl.DateTimeFormat('pt-BR', { timeZone: BUSINESS_TIME_ZONE, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(date);
    return `Próximo horário hoje às ${time}`;
  }

  const dateTime = new Intl.DateTimeFormat('pt-BR', { timeZone: BUSINESS_TIME_ZONE, day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(
    date,
  );
  return `Próximo horário ${dateTime}`;
}

type BarbersPageStoreExclude = 'navigate' | 'barbersQuery' | 'availabilityQueries';

export class BarbersPageStore {
  selectedSpecialty = ALL;

  private readonly navigate: (path: string) => void;
  private readonly barbersQuery = new MobxQuery<PublicBarber[]>();
  private readonly availabilityQueries = new Map<number, MobxQuery<NextAvailabilityResponse>>();

  constructor(navigate: (path: string) => void) {
    this.navigate = navigate;
    makeAutoObservable<BarbersPageStore, BarbersPageStoreExclude>(this, { navigate: false, barbersQuery: false, availabilityQueries: false }, { autoBind: true });
  }

  // ---------- Queries ----------
  private get barbersResult() {
    return this.barbersQuery.query({ queryKey: ['barbers', { scope: 'public-site' }], queryFn: getPublicBarbers, staleTime: 5 * 60 * 1000 });
  }

  private availabilityResult(barberId: number) {
    let query = this.availabilityQueries.get(barberId);
    if (!query) {
      query = new MobxQuery<NextAvailabilityResponse>();
      this.availabilityQueries.set(barberId, query);
    }
    return query.query({ queryKey: ['availability-next', { barberId, serviceId: 1 }], queryFn: () => getBarberNextAvailability(barberId), staleTime: 30 * 1000, retry: 1 });
  }

  // ---------- Estados ----------
  get isPending() {
    return this.barbersResult.isPending;
  }

  get isError() {
    return this.barbersResult.isError;
  }

  get isSuccess() {
    return this.barbersResult.isSuccess;
  }

  get isEmpty() {
    return this.barbers.length === 0;
  }

  // ---------- Dados derivados ----------
  get barbers() {
    return this.barbersResult.data ?? [];
  }

  get specialties() {
    return [...new Set(this.barbers.flatMap((barber) => barber.specialties ?? []))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }

  get specialtyOptions() {
    return [ALL, ...this.specialties].map((label) => ({ label, selected: label === this.selectedSpecialty }));
  }

  get filteredBarbers() {
    return this.barbers.filter((barber) => this.selectedSpecialty === ALL || barber.specialties?.includes(this.selectedSpecialty));
  }

  get hasNoFilteredBarbers() {
    return this.filteredBarbers.length === 0;
  }

  get cards() {
    return this.filteredBarbers.map((barber) => {
      const availability = this.availabilityResult(barber.id);
      return {
        id: barber.id,
        name: barber.name,
        photoUrl: barber.photo ?? undefined,
        specialties: barber.specialties,
        availabilityError: availability.isError,
        availabilityText:
          availability.isPending ? 'Consultando próximo horário…'
          : availability.isError ? 'Não foi possível consultar horários.'
          : getAvailabilityText(availability.data?.slot?.start),
      };
    });
  }

  // ---------- Actions ----------
  setSpecialty(value: string) {
    this.selectedSpecialty = value;
  }

  refetch() {
    void this.barbersResult.refetch();
  }

  refetchAvailability(barberId: number) {
    void this.availabilityResult(barberId).refetch();
  }

  startBooking(barberId: number) {
    const draft = useBookingDraftStore.getState();
    draft.setBarberId(String(barberId));
    draft.setStep('services');
    this.navigate(`/agendar?barberId=${barberId}`);
  }
}
