/* eslint-disable no-useless-assignment */
import { AvailabilitySlot, AvailableBarber, createSlotHold, deleteSlotHold, getAvailabilityDays, getAvailabilitySlots, getAvailableBarbers } from '@/modules/booking/api/booking';

import { formatDate } from '@/shared/lib/format';
import { HttpError } from '@/shared/lib/http';
import { MobxQuery } from '@/shared/lib/query';
import { queryClient } from '@/shared/lib/query-client';
import { BUSINESS_TIME_ZONE } from '@/shared/lib/time';
import { useBookingDraftStore } from '@/shared/stores/booking-draft-store';

import { createAtom, makeAutoObservable, runInAction } from 'mobx';

import type { KeyboardEvent } from 'react';

type DaysResponse = Awaited<ReturnType<typeof getAvailabilityDays>>;
type SlotsResponse = Awaited<ReturnType<typeof getAvailabilitySlots>>;

type SlotStepPageStoreExclude = 'daysQuery' | 'slotsQuery' | 'barbersQuery' | 'navigate' | 'draftAtom' | 'unsubscribeDraft';

function currentBusinessMonth(): string {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: BUSINESS_TIME_ZONE, year: 'numeric', month: '2-digit' }).formatToParts(new Date());
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? '';
  return `${part('year')}-${part('month')}`;
}

function shiftMonth(value: string, amount: number): string {
  const [year, month] = value.split('-').map(Number);
  const shifted = new Date(Date.UTC(year, month - 1 + amount, 1));
  return `${shifted.getUTCFullYear()}-${String(shifted.getUTCMonth() + 1).padStart(2, '0')}`;
}

function weekdayOffset(date: string): number {
  const [year, month, day] = date.split('-').map(Number);
  return (new Date(Date.UTC(year, month - 1, day)).getUTCDay() + 6) % 7;
}

function businessTime(value: string): string {
  return new Intl.DateTimeFormat('pt-BR', { timeZone: BUSINESS_TIME_ZONE, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(value));
}

function getClientExpiry(expiresAt: string, serverTime: string): string {
  const expiration = new Date(expiresAt).getTime();
  const serverNow = new Date(serverTime).getTime();
  if (!Number.isFinite(expiration) || !Number.isFinite(serverNow)) return expiresAt;
  return new Date(Date.now() + Math.max(0, expiration - serverNow)).toISOString();
}

async function releaseHold(key: string): Promise<void> {
  try {
    await deleteSlotHold(key);
  } catch (error) {
    if (error instanceof HttpError && error.status === 404) return;
    throw error;
  }
}

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

function validServices(serviceIds: string[]) {
  return serviceIds.length > 0 && serviceIds.length <= 4;
}

export class SlotStepPageStore {
  month = useBookingDraftStore.getState().date?.slice(0, 7) ?? currentBusinessMonth();
  focusedDate: string | null = useBookingDraftStore.getState().date;
  holdError: string | null = null;
  holdNotice: string | null = null;
  isChangingDate = false;
  isCreatingHold = false;
  pendingReleases = 0;

  private readonly navigate: (path: string) => void;
  private readonly daysQuery = new MobxQuery<DaysResponse>();
  private readonly slotsQuery = new MobxQuery<SlotsResponse>();
  private readonly barbersQuery = new MobxQuery<AvailableBarber[]>();

  // Zustand não é observável pelo MobX: este atom reassina o draft só enquanto a página observa.
  private unsubscribeDraft?: () => void;
  private readonly draftAtom = createAtom(
    'booking-draft',
    () => {
      this.unsubscribeDraft = useBookingDraftStore.subscribe(() => this.draftAtom.reportChanged());
    },
    () => this.unsubscribeDraft?.(),
  );

  constructor(navigate: (path: string) => void) {
    this.navigate = navigate;
    makeAutoObservable<SlotStepPageStore, SlotStepPageStoreExclude>(
      this,
      { daysQuery: false, slotsQuery: false, barbersQuery: false, navigate: false, draftAtom: false, unsubscribeDraft: false },
      { autoBind: true },
    );
  }

  // ---------- Draft (Zustand) ----------
  private get draft() {
    this.draftAtom.reportObserved();
    return useBookingDraftStore.getState();
  }

  get hasServices() {
    return this.draft.serviceIds.length > 0;
  }

  get barberId() {
    return this.draft.barberId;
  }

  get selectedDate() {
    return this.draft.date;
  }

  get selectedTime() {
    return this.draft.time;
  }

  get holdKey() {
    return this.draft.holdKey;
  }

  get holdExpiresAt() {
    return this.draft.holdExpiresAt;
  }

  // ---------- Queries ----------
  private get daysResult() {
    const { serviceIds, barberId } = this.draft;
    const month = this.month;
    return this.daysQuery.query({
      queryKey: ['availability-days', { serviceIds, month, barberId }],
      queryFn: () => getAvailabilityDays(serviceIds, month, barberId),
      enabled: validServices(serviceIds) && /^\d{4}-\d{2}$/.test(month),
      staleTime: 30_000,
    });
  }

  private get slotsResult() {
    const { serviceIds, date, barberId } = this.draft;
    return this.slotsQuery.query({
      queryKey: ['availability-slots', { serviceIds, date, barberId }],
      queryFn: () => getAvailabilitySlots(serviceIds, date ?? '', barberId),
      enabled: validServices(serviceIds) && Boolean(date),
      staleTime: 10_000,
    });
  }

  private get barbersResult() {
    const { serviceIds } = this.draft;
    return this.barbersQuery.query({
      queryKey: ['availability-barbers', { serviceIds }],
      queryFn: () => getAvailableBarbers(serviceIds),
      enabled: validServices(serviceIds),
      staleTime: 30_000,
      retry: 1,
    });
  }

  // ---------- Dias ----------
  get days() {
    return this.daysResult.data ?? [];
  }

  get isDaysPending() {
    return this.daysResult.isPending;
  }

  get isDaysError() {
    return this.daysResult.isError;
  }

  get isDaysSuccess() {
    return this.daysResult.isSuccess;
  }

  get leadingDays() {
    return this.days.length ? weekdayOffset(this.days[0].date) : 0;
  }

  get focusDate() {
    const days = this.days;
    if (days.some((day) => day.date === this.focusedDate && day.available)) return this.focusedDate;
    return days.find((day) => day.date === this.selectedDate && day.available)?.date ?? days.find((day) => day.available)?.date;
  }

  get noAvailableDays() {
    return this.days.every((day) => !day.available);
  }

  get headingMonth() {
    return formatDate(`${this.month}-01`, 'MMMM yyyy');
  }

  get isFirstMonth() {
    return this.month <= currentBusinessMonth();
  }

  // ---------- Horários ----------
  get isSlotsPending() {
    return this.slotsResult.isPending;
  }

  get isSlotsError() {
    return this.slotsResult.isError;
  }

  get isSlotsSuccess() {
    return this.slotsResult.isSuccess;
  }

  get slotOptions() {
    const byTime = new Map<string, AvailabilitySlot>();
    for (const slot of this.slotsResult.data ?? []) {
      const time = businessTime(slot.start);
      if (!byTime.has(time)) byTime.set(time, slot);
    }
    return { byTime, slots: [...byTime.keys()].map((time) => ({ time, available: true })) };
  }

  get gridSelectedTime() {
    return this.activeHold ? null : this.selectedTime;
  }

  get slotEmptyMessage() {
    return this.activeHold ? 'Escolha outro horário ou continue com a reserva atual.' : 'Não há horários para esta data. Escolha outro dia.';
  }

  // ---------- Reserva ----------
  get hasStoredHold() {
    return Boolean(this.holdKey && this.holdExpiresAt && this.selectedDate && this.selectedTime);
  }

  get activeHold() {
    return Boolean(this.hasStoredHold && this.holdExpiresAt && new Date(this.holdExpiresAt).getTime() > Date.now());
  }

  get heldBarber() {
    return this.barbersResult.data?.find((barber) => String(barber.id) === this.barberId)?.name;
  }

  get isBusy() {
    return this.isChangingDate || this.isCreatingHold || this.pendingReleases > 0;
  }

  // ---------- Textos ----------
  get headerDescription() {
    return this.barberId ? `Veja os horários disponíveis para ${this.heldBarber ?? 'o profissional escolhido'}.` : 'Veja os horários de todos os profissionais que atendem seus serviços.';
  }

  get footerHint() {
    return this.barberId ? 'A reserva temporária mantém seu horário por cinco minutos.' : 'Ao escolher um horário, o profissional correspondente será definido automaticamente.';
  }

  // ---------- Actions ----------
  refetchDays() {
    void this.daysResult.refetch();
  }

  refetchSlots() {
    void this.slotsResult.refetch();
  }

  setFocusedDate(date: string) {
    this.focusedDate = date;
  }

  previousMonth() {
    this.month = shiftMonth(this.month, -1);
  }

  nextMonth() {
    this.month = shiftMonth(this.month, 1);
  }

  private invalidateAvailability() {
    void queryClient.invalidateQueries({ queryKey: ['availability-days'] });
    void queryClient.invalidateQueries({ queryKey: ['availability-slots'] });
  }

  private async release(key: string) {
    this.pendingReleases += 1;
    try {
      await releaseHold(key);
      this.invalidateAvailability();
    } finally {
      runInAction(() => {
        this.pendingReleases -= 1;
      });
    }
  }

  private async createHold(slot: AvailabilitySlot, date: string, previousHoldKey: string | null) {
    const { serviceIds } = this.draft;
    this.isCreatingHold = true;
    try {
      if (previousHoldKey) await releaseHold(previousHoldKey);
      const hold = await createSlotHold({ barberId: slot.barberId, serviceIds, start: slot.start });
      runInAction(() => {
        const draft = useBookingDraftStore.getState();
        draft.setBarberId(String(hold.barberId));
        draft.setSlot(date, businessTime(hold.start), { key: hold.key, expiresAt: getClientExpiry(hold.expiresAt, hold.serverTime) });
        this.holdError = null;
        this.holdNotice = `Horário reservado às ${businessTime(hold.start)}. Ele ficará guardado por cinco minutos.`;
      });
    } catch (error) {
      runInAction(() => {
        if (previousHoldKey) useBookingDraftStore.getState().setSlot(date, null, null);
        this.holdError =
          error instanceof HttpError && error.status === 409 ?
            'Esse horário acabou de ser reservado. Atualizamos as opções; escolha outro horário.'
          : errorMessage(error, 'Não foi possível reservar esse horário. Tente novamente.');
      });
    } finally {
      runInAction(() => {
        this.isCreatingHold = false;
      });
      this.invalidateAvailability();
    }
  }

  async chooseDate(date: string) {
    if (date === this.selectedDate || this.isBusy) return;
    const holdKey = this.holdKey;
    this.holdError = null;
    this.holdNotice = null;
    this.isChangingDate = true;
    try {
      if (holdKey) await this.release(holdKey);
      runInAction(() => {
        useBookingDraftStore.getState().setSlot(date, null, null);
        if (holdKey) this.holdNotice = 'Reserva liberada. Escolha um horário para esta data.';
      });
    } catch (error) {
      runInAction(() => {
        this.holdError = errorMessage(error, 'Não foi possível liberar a reserva anterior.');
      });
    } finally {
      runInAction(() => {
        this.isChangingDate = false;
      });
    }
  }

  chooseTime(time: string) {
    const date = this.selectedDate;
    if (!date || this.isBusy) return;
    const slot = this.slotOptions.byTime.get(time);
    if (!slot) return;
    this.holdError = null;
    this.holdNotice = null;
    void this.createHold(slot, date, this.holdKey);
  }

  handleHoldExpired() {
    const expiredKey = this.holdKey;
    useBookingDraftStore.getState().setSlot(this.selectedDate, null, null);
    this.holdNotice = 'Sua reserva expirou. Escolha outro horário para continuar.';
    if (expiredKey) void this.release(expiredKey).catch(() => undefined);
  }

  async releaseCurrentHold() {
    const holdKey = this.holdKey;
    if (!holdKey || this.isBusy) return;
    this.holdError = null;
    this.holdNotice = null;
    try {
      await this.release(holdKey);
      runInAction(() => {
        useBookingDraftStore.getState().setSlot(this.selectedDate, null, null);
        this.holdNotice = 'Reserva liberada. Você pode escolher outro horário.';
      });
    } catch (error) {
      runInAction(() => {
        this.holdError = errorMessage(error, 'Não foi possível liberar o horário reservado.');
      });
    }
  }

  continueBooking() {
    if (!this.activeHold || !this.holdKey) return;
    useBookingDraftStore.getState().setStep('details');
    this.navigate('/agendar/dados');
  }

  handleCalendarDayKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const { key } = event;
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(key) || this.isBusy) return;

    const days = this.days;
    const calendar = event.currentTarget.closest('[data-booking-calendar]');
    const currentIndex = Number(event.currentTarget.dataset.calendarIndex);
    const firstIndex = this.leadingDays;
    const lastIndex = this.leadingDays + days.length - 1;
    let targetIndex: number;
    let step: number;
    let boundary = firstIndex;

    if (key === 'Home' || key === 'End') {
      const rowStart = Math.floor(currentIndex / 7) * 7;
      const rowEnd = rowStart + 6;
      const rowFirst = Math.max(firstIndex, rowStart);
      const rowLast = Math.min(lastIndex, rowEnd);
      targetIndex = key === 'Home' ? rowFirst : rowLast;
      step = key === 'Home' ? 1 : -1;
      boundary = key === 'Home' ? rowLast : rowFirst;
    } else {
      step =
        key === 'ArrowRight' ? 1
        : key === 'ArrowLeft' ? -1
        : key === 'ArrowDown' ? 7
        : -7;
      targetIndex = currentIndex + step;
      boundary = step > 0 ? lastIndex : firstIndex;
    }

    const scanStep = Math.sign(step);
    while (targetIndex >= firstIndex && targetIndex <= lastIndex && (scanStep > 0 ? targetIndex <= boundary : targetIndex >= boundary)) {
      const day = days[targetIndex - firstIndex];
      const target = calendar?.querySelector<HTMLButtonElement>(`button[data-calendar-index="${targetIndex}"]`);
      if (day?.available && target && !target.disabled) {
        event.preventDefault();
        this.focusedDate = day.date;
        target.focus();
        return;
      }
      targetIndex += scanStep;
    }
  }
}
