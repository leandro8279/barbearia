import { makeAutoObservable, reaction } from 'mobx';

export type BookingStep = 'services' | 'barber' | 'slot' | 'details' | 'review';

export interface BookingDraftPersisted {
  serviceIds: string[];
  barberId: string | null;
  date: string | null;
  time: string | null;
  holdKey: string | null;
  holdExpiresAt: string | null;
  customerName: string;
  customerPhone: string;
}

export interface BookingDraftState extends BookingDraftPersisted {
  step: BookingStep;
  setStep: (step: BookingStep) => void;
  setServiceIds: (serviceIds: string[]) => void;
  setBarberId: (barberId: string | null) => void;
  setSlot: (date: string | null, time: string | null, hold?: { key: string; expiresAt: string } | null) => void;
  setCustomer: (customer: { name: string; phone: string }) => void;
  reset: () => void;
  clearAfterBooking: () => void;
}

const STORAGE_KEY = 'barbearia-booking-draft';
const STORAGE_VERSION = 1;

const nullableString = (value: unknown): string | null => (typeof value === 'string' ? value : null);

type BookingDraftStoreExclude = 'listeners' | 'cached' | 'disposers';

export class BookingDraftStore {
  serviceIds: string[] = [];
  barberId: string | null = null;
  date: string | null = null;
  time: string | null = null;
  holdKey: string | null = null;
  holdExpiresAt: string | null = null;
  customerName = '';
  customerPhone = '';
  step: BookingStep = 'services';

  private readonly listeners = new Set<(state: BookingDraftState, previous: BookingDraftState) => void>();
  private cached: BookingDraftState;
  private readonly disposers: Array<() => void> = [];

  constructor() {
    this.hydrate();
    makeAutoObservable<BookingDraftStore, BookingDraftStoreExclude>(this, { listeners: false, cached: false, disposers: false }, { autoBind: true });
    this.cached = this.state;

    // Persistência: grava sempre que a parte persistível mudar.
    this.disposers.push(reaction(() => JSON.stringify(this.persisted), (serialized) => this.persist(serialized)));

    // Notifica assinantes externos com um novo snapshot (identidade nova a cada mudança).
    this.disposers.push(
      reaction(
        () => this.state,
        (next) => {
          const previous = this.cached;
          this.cached = next;
          this.listeners.forEach((listener) => listener(next, previous));
        },
      ),
    );
  }

  // ---------- Dados derivados ----------
  get persisted(): BookingDraftPersisted {
    return {
      serviceIds: [...this.serviceIds],
      barberId: this.barberId,
      date: this.date,
      time: this.time,
      holdKey: this.holdKey,
      holdExpiresAt: this.holdExpiresAt,
      customerName: '',
      customerPhone: '',
    };
  }

  // Snapshot plano, no mesmo formato do estado do Zustand (dados + actions).
  get state(): BookingDraftState {
    return {
      serviceIds: [...this.serviceIds],
      barberId: this.barberId,
      date: this.date,
      time: this.time,
      holdKey: this.holdKey,
      holdExpiresAt: this.holdExpiresAt,
      customerName: this.customerName,
      customerPhone: this.customerPhone,
      step: this.step,
      setStep: this.setStep,
      setServiceIds: this.setServiceIds,
      setBarberId: this.setBarberId,
      setSlot: this.setSlot,
      setCustomer: this.setCustomer,
      reset: this.reset,
      clearAfterBooking: this.clearAfterBooking,
    };
  }

  // ---------- Assinatura externa (usada pela camada de compatibilidade) ----------
  getSnapshot(): BookingDraftState {
    return this.cached;
  }

  subscribe(listener: (state: BookingDraftState, previous: BookingDraftState) => void) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  // ---------- Actions ----------
  setStep(step: BookingStep) {
    this.step = step;
  }

  setServiceIds(serviceIds: string[]) {
    this.serviceIds = serviceIds;
    this.clearSelection();
  }

  setBarberId(barberId: string | null) {
    if (this.barberId === barberId) return;
    this.barberId = barberId;
    this.date = null;
    this.time = null;
    this.holdKey = null;
    this.holdExpiresAt = null;
  }

  setSlot(date: string | null, time: string | null, hold: { key: string; expiresAt: string } | null = null) {
    this.date = date;
    this.time = time;
    this.holdKey = hold?.key ?? null;
    this.holdExpiresAt = hold?.expiresAt ?? null;
  }

  setCustomer({ name, phone }: { name: string; phone: string }) {
    this.customerName = name;
    this.customerPhone = phone;
  }

  reset() {
    this.clearAll();
    this.step = 'services';
  }

  clearAfterBooking() {
    this.clearAll();
    this.step = 'review';
  }

  // ---------- Internos ----------
  private clearSelection() {
    this.barberId = null;
    this.date = null;
    this.time = null;
    this.holdKey = null;
    this.holdExpiresAt = null;
  }

  private clearAll() {
    this.serviceIds = [];
    this.clearSelection();
    this.customerName = '';
    this.customerPhone = '';
  }

  private hydrate() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as { state?: Record<string, unknown>; version?: number };
      if (parsed?.version !== STORAGE_VERSION || !parsed.state) return;
      const saved = parsed.state;
      this.serviceIds = Array.isArray(saved.serviceIds) ? saved.serviceIds.filter((id): id is string => typeof id === 'string') : [];
      this.barberId = nullableString(saved.barberId);
      this.date = nullableString(saved.date);
      this.time = nullableString(saved.time);
      this.holdKey = nullableString(saved.holdKey);
      this.holdExpiresAt = nullableString(saved.holdExpiresAt);
    } catch {
      // storage indisponível ou JSON inválido: começa com o rascunho vazio.
    }
  }

  private persist(serialized: string) {
    try {
      localStorage.setItem(STORAGE_KEY, `{"state":${serialized},"version":${STORAGE_VERSION}}`);
    } catch {
      // storage cheio/bloqueado: o rascunho segue só em memória.
    }
  }
}

export const bookingDraftStore = new BookingDraftStore();
