import { createGuestSession } from '@/modules/auth/api/auth';
import { BookingEstimate, BookingPolicy, createAppointment, CreatedAppointment, deleteSlotHold, getAvailableBarbers, getBookingEstimate, getBookingPolicy } from '@/modules/booking/api/booking';
import { getPublicServiceCatalog } from '@/modules/site/api/services';

import { formatBRL, formatDateTime, formatDuration } from '@/shared/lib/format';
import { HttpError } from '@/shared/lib/http';
import { MobxMutation } from '@/shared/lib/mutation';
import { MobxQuery } from '@/shared/lib/query';
import { queryClient } from '@/shared/lib/query-client';
import { BUSINESS_TIME_ZONE, FIXED_OFFSET } from '@/shared/lib/time';
import { useBookingDraftStore } from '@/shared/stores/booking-draft-store';
import { useSessionStore } from '@/shared/stores/session-store';

import { compareStructural, makeAutoObservable, observableRef, reaction, runInAction } from 'mobx';

import type { BookingReviewValues } from '@/modules/booking/schemas/booking-review.schema';
import type { UseFormReturn } from 'react-hook-form';

type Catalog = Awaited<ReturnType<typeof getPublicServiceCatalog>>;
type Barbers = Awaited<ReturnType<typeof getAvailableBarbers>>;

type DraftState = ReturnType<typeof useBookingDraftStore.getState>;
type DraftSnapshot = Pick<DraftState, 'serviceIds' | 'barberId' | 'date' | 'time' | 'holdKey' | 'holdExpiresAt' | 'customerName' | 'customerPhone'>;

interface SuggestedSlot {
  barberId: number;
  start: string;
}

interface ReviewPaymentStepPageStoreDeps {
  navigate: (path: string) => void;
  form: UseFormReturn<BookingReviewValues>;
}

type ReviewPaymentStepPageStoreExclude = 'navigate' | 'form' | 'catalogQuery' | 'barbersQuery' | 'estimateQuery' | 'policyQuery' | 'bookingMutation' | 'expiryTimer' | 'completed';

function readDraft(): DraftSnapshot {
  const state = useBookingDraftStore.getState();
  return {
    serviceIds: state.serviceIds,
    barberId: state.barberId,
    date: state.date,
    time: state.time,
    holdKey: state.holdKey,
    holdExpiresAt: state.holdExpiresAt,
    customerName: state.customerName,
    customerPhone: state.customerPhone,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function serverErrorMessage(error: unknown): string {
  if (error instanceof HttpError && isRecord(error.details) && typeof error.details.error === 'string') return error.details.error;
  return error instanceof Error && error.message ? error.message : 'Não foi possível confirmar o agendamento. Tente novamente.';
}

function suggestedSlotFromError(error: unknown): SuggestedSlot | null {
  if (!(error instanceof HttpError) || error.status !== 409 || !isRecord(error.details) || !isRecord(error.details.details)) return null;
  const slot = error.details.details.suggestedSlot;
  if (!isRecord(slot) || typeof slot.barberId !== 'number' || typeof slot.start !== 'string') return null;
  return { barberId: slot.barberId, start: slot.start };
}

function businessDateTime(value: string): { date: string; time: string } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: BUSINESS_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(value));
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? '';
  return { date: `${part('year')}-${part('month')}-${part('day')}`, time: `${part('hour')}:${part('minute')}` };
}

function rangeLabel(min: number, max: number, format: (value: number) => string): string {
  return min === max ? format(min) : `${format(min)}–${format(max)}`;
}

function isHoldExpired(expiresAt: string | null): boolean {
  if (!expiresAt) return true;
  const time = Date.parse(expiresAt);
  return !Number.isFinite(time) || time <= Date.now();
}

export class ReviewPaymentStepPageStore {
  draft: DraftSnapshot = readDraft();
  reservationExpired: boolean;
  submitError: string | null = null;
  suggestedSlot: SuggestedSlot | null = null;
  accountConflict = false;

  readonly form: UseFormReturn<BookingReviewValues>;

  private readonly navigate: (path: string) => void;
  private completed = false;
  private expiryTimer: number | undefined = undefined;

  private readonly catalogQuery = new MobxQuery<Catalog>();
  private readonly barbersQuery = new MobxQuery<Barbers>();
  private readonly estimateQuery = new MobxQuery<BookingEstimate>();
  private readonly policyQuery = new MobxQuery<BookingPolicy>();
  private readonly bookingMutation: MobxMutation<CreatedAppointment, unknown, void>;

  constructor({ navigate, form }: ReviewPaymentStepPageStoreDeps) {
    this.navigate = navigate;
    this.form = form;
    this.reservationExpired = isHoldExpired(this.draft.holdExpiresAt);
    this.bookingMutation = new MobxMutation<CreatedAppointment, unknown, void>({
      mutationFn: () => this.createBooking(),
      onSuccess: (appointment) => this.handleBookingSuccess(appointment),
      onError: (error) => this.handleBookingError(error),
    });

    makeAutoObservable<ReviewPaymentStepPageStore, ReviewPaymentStepPageStoreExclude>(
      this,
      {
        draft: observableRef,
        form: false,
        navigate: false,
        catalogQuery: false,
        barbersQuery: false,
        estimateQuery: false,
        policyQuery: false,
        bookingMutation: false,
        expiryTimer: false,
        completed: false,
      },
      { autoBind: true },
    );
  }

  // ---------- Ciclo de vida (assinaturas externas) ----------
  connect() {
    const unsubscribeDraft = useBookingDraftStore.subscribe(() => this.syncDraft());

    const disposeExpiry = reaction(
      () => this.draft.holdExpiresAt,
      () => this.scheduleExpiry(),
      { fireImmediately: true },
    );

    const disposeRedirect = reaction(
      () => [this.redirectTarget, this.hasActiveReservation] as const,
      ([target, active]) => {
        if (this.completed) return;
        if (target) {
          this.navigate(target);
          return;
        }
        if (active) useBookingDraftStore.getState().setStep('review');
      },
      { fireImmediately: true, equals: compareStructural },
    );

    return () => {
      unsubscribeDraft();
      disposeExpiry();
      disposeRedirect();
      window.clearTimeout(this.expiryTimer);
      this.bookingMutation.dispose();
    };
  }

  private syncDraft() {
    const next = readDraft();
    if (compareStructural(this.draft, next)) return;
    this.draft = next;
  }

  private scheduleExpiry() {
    window.clearTimeout(this.expiryTimer);
    const expiresAt = this.draft.holdExpiresAt;
    const remaining = expiresAt ? Date.parse(expiresAt) - Date.now() : Number.NaN;
    if (!Number.isFinite(remaining) || remaining <= 0) {
      this.reservationExpired = true;
      return;
    }
    this.reservationExpired = false;
    this.expiryTimer = window.setTimeout(() => this.markReservationExpired(), remaining);
  }

  // ---------- Queries ----------
  private get hasValidServiceCount() {
    return this.draft.serviceIds.length > 0 && this.draft.serviceIds.length <= 4;
  }

  private get catalogResult() {
    return this.catalogQuery.query({ queryKey: ['public-service-catalog'], queryFn: () => getPublicServiceCatalog(), staleTime: 5 * 60 * 1000 });
  }

  private get barbersResult() {
    const serviceIds = this.draft.serviceIds;
    return this.barbersQuery.query({
      queryKey: ['availability-barbers', { serviceIds }],
      queryFn: () => getAvailableBarbers(serviceIds),
      enabled: this.hasValidServiceCount,
      staleTime: 30_000,
      retry: 1,
    });
  }

  private get estimateResult() {
    const { serviceIds, barberId } = this.draft;
    return this.estimateQuery.query({
      queryKey: ['booking-estimate', { serviceIds, barberId }],
      queryFn: () => getBookingEstimate(serviceIds, barberId),
      enabled: this.hasValidServiceCount,
      staleTime: 30_000,
    });
  }

  private get policyResult() {
    return this.policyQuery.query({ queryKey: ['booking-policy'], queryFn: getBookingPolicy, staleTime: 60_000 });
  }

  // ---------- Estados ----------
  get hasServices() {
    return this.draft.serviceIds.length > 0;
  }

  get hasBookingDetails() {
    const { serviceIds, barberId, date, time, holdKey, holdExpiresAt, customerName, customerPhone } = this.draft;
    return Boolean(serviceIds.length && barberId && date && time && holdKey && holdExpiresAt && customerName && customerPhone);
  }

  get hasActiveReservation() {
    return this.hasBookingDetails && !this.reservationExpired;
  }

  get redirectTarget(): string | null {
    const { serviceIds, barberId, date, time, holdKey, holdExpiresAt, customerName, customerPhone } = this.draft;
    if (!serviceIds.length) return '/agendar';
    if (!barberId || !date || !time || !holdKey || !holdExpiresAt) return '/agendar/horario';
    if (!customerName || !customerPhone) return '/agendar/dados';
    return null;
  }

  get isLoading() {
    return this.catalogResult.isPending || this.barbersResult.isPending || this.estimateResult.isPending || this.policyResult.isPending;
  }

  get isSuccess() {
    return this.catalogResult.isSuccess || this.barbersResult.isSuccess || this.estimateResult.isSuccess || this.policyResult.isSuccess;
  }

  get hasQueryError() {
    return this.catalogResult.isError || this.barbersResult.isError || this.estimateResult.isError || this.policyResult.isError;
  }

  get hasQuerySuccess() {
    return this.catalogResult.isSuccess || this.barbersResult.isSuccess || this.estimateResult.isSuccess || this.policyResult.isSuccess;
  }

  get isPolicyPending() {
    return this.policyResult.isPending;
  }

  get isPolicySuccess() {
    return this.policyResult.isSuccess;
  }

  get isSubmitting() {
    return this.bookingMutation.isPending;
  }

  // ---------- Dados derivados ----------
  get services() {
    const ids = this.draft.serviceIds;
    return (this.catalogResult.data?.services ?? []).filter((service) => ids.includes(String(service.id)));
  }

  get serviceSkeletonCount() {
    return Math.max(this.draft.serviceIds.length, 1);
  }

  private get barber() {
    return this.barbersResult.data?.find((item) => String(item.id) === this.draft.barberId);
  }

  get barberName() {
    return this.barber?.name ?? '—';
  }

  get holdExpiresAt() {
    return this.draft.holdExpiresAt;
  }

  get showCountdown() {
    return this.hasActiveReservation && Boolean(this.draft.holdExpiresAt);
  }

  get dateTimeLabel() {
    const { date, time } = this.draft;
    return date && time ? formatDateTime(`${date}T${time}:00${FIXED_OFFSET}`) : '—';
  }

  get priceLabel() {
    const estimate = this.estimateResult.data;
    return estimate ? rangeLabel(estimate.subtotal.min, estimate.subtotal.max, formatBRL) : '—';
  }

  get durationLabel() {
    const estimate = this.estimateResult.data;
    return estimate ? rangeLabel(estimate.durationMin.min, estimate.durationMin.max, formatDuration) : '—';
  }

  get policyConsentText() {
    const hours = this.policyResult.data?.cancelBeforeHours;
    return hours === 0 ? 'posso solicitar o cancelamento a qualquer momento antes do atendimento.' : `solicite o cancelamento com pelo menos ${hours ?? '—'} horas de antecedência.`;
  }

  get policyCardText() {
    const hours = this.policyResult.data?.cancelBeforeHours;
    return hours === 0 ?
        'Entre em contato com a barbearia antes do horário reservado para solicitar o cancelamento.'
      : `Cancelamentos devem ser solicitados com pelo menos ${hours ?? '—'} horas de antecedência do atendimento.`;
  }

  get canConfirm() {
    return (
      this.hasActiveReservation &&
      !this.isLoading &&
      !this.hasQueryError &&
      this.services.length === this.draft.serviceIds.length &&
      Boolean(this.barber && this.estimateResult.data && this.policyResult.data)
    );
  }

  get confirmDisabled() {
    return !this.canConfirm || this.isSubmitting;
  }

  get retryDisabled() {
    return this.confirmDisabled;
  }

  get actionLabel() {
    return this.isSubmitting ? 'Confirmando…' : 'Confirmar agendamento';
  }

  get suggestedSlotLabel() {
    return this.suggestedSlot ? formatDateTime(this.suggestedSlot.start) : null;
  }

  get offersAvailabilityReturn() {
    const error = this.bookingMutation.error;
    return Boolean(this.suggestedSlot) || (error instanceof HttpError && error.status === 409);
  }

  // ---------- Mutation ----------
  private async createBooking() {
    const { serviceIds, barberId, date, time, holdKey, customerName, customerPhone } = this.draft;
    const session = useSessionStore.getState();
    const authorizationToken = session.user?.role === 'customer' && session.token ? undefined : (await createGuestSession({ name: customerName, phone: customerPhone })).token;
    return createAppointment({ serviceIds, barberId: Number(barberId), start: new Date(`${date}T${time}:00${FIXED_OFFSET}`).toISOString(), holdKey: holdKey ?? '' }, authorizationToken);
  }

  private handleBookingSuccess(appointment: CreatedAppointment) {
    void queryClient.invalidateQueries({ queryKey: ['availability-days'] });
    void queryClient.invalidateQueries({ queryKey: ['availability-slots'] });
    void queryClient.invalidateQueries({ queryKey: ['appointments'] });
    this.completed = true;
    useBookingDraftStore.getState().clearAfterBooking();
    const tokenFragment = appointment.guestToken ? `#token=${encodeURIComponent(appointment.guestToken)}` : '';
    this.navigate(`/agendar/confirmado/${appointment.id}${tokenFragment}`);
  }

  private handleBookingError(error: unknown) {
    const suggestion = suggestedSlotFromError(error);
    const serverMessage = serverErrorMessage(error);
    const isConflict = error instanceof HttpError && error.status === 409;
    this.suggestedSlot = suggestion;
    this.accountConflict = isConflict && /telefone pertence a uma conta/i.test(serverMessage);
    this.submitError =
      isConflict && suggestion ? `Esse horário não está mais disponível. Próximo horário sugerido: ${formatDateTime(suggestion.start)}.`
      : isConflict ? 'A reserva temporária expirou ou deixou de estar disponível. Escolha outro horário para continuar.'
      : serverMessage;
  }

  // ---------- Actions ----------
  handleSubmit(event?: React.BaseSyntheticEvent) {
    return this.form.handleSubmit(this.confirmBooking)(event);
  }

  async confirmBooking() {
    this.submitError = null;
    this.suggestedSlot = null;
    this.accountConflict = false;
    await this.bookingMutation.mutateAsync();
  }

  markReservationExpired() {
    this.reservationExpired = true;
  }

  async returnToAvailability() {
    const { holdKey, date, barberId } = this.draft;
    if (holdKey) {
      try {
        await deleteSlotHold(holdKey);
      } catch (error) {
        if (!(error instanceof HttpError && error.status === 404)) {
          runInAction(() => {
            this.submitError = 'Não foi possível liberar a reserva anterior. Tente novamente antes de escolher outro horário.';
          });
          return;
        }
      }
    }
    const draft = useBookingDraftStore.getState();
    const suggested = this.suggestedSlot;
    const targetDate = suggested ? businessDateTime(suggested.start).date : date;
    if (suggested && String(suggested.barberId) !== barberId) draft.setBarberId(String(suggested.barberId));
    draft.setSlot(targetDate, null, null);
    draft.setStep('slot');
    this.navigate('/agendar/horario');
  }

  retryQueries() {
    void this.catalogResult.refetch();
    void this.barbersResult.refetch();
    void this.estimateResult.refetch();
    void this.policyResult.refetch();
  }

  goToCustomerDetails() {
    this.navigate('/agendar/dados');
  }
}
