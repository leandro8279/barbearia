import { useSyncExternalStore } from 'react';

import { bookingDraftStore } from '@/shared/stores/booking-draft.store';

import type { BookingDraftState } from '@/shared/stores/booking-draft.store';

export type { BookingDraftPersisted, BookingDraftState, BookingStep } from '@/shared/stores/booking-draft.store';

// Ponte temporária: mantém a API do Zustand (hook com seletor, getState e subscribe)
// para que os consumidores atuais continuem funcionando sem alteração.
// Remover quando todos usarem `bookingDraftStore` diretamente.
function useBookingDraftStoreHook<T>(selector: (state: BookingDraftState) => T): T {
  return useSyncExternalStore(
    (onChange) => bookingDraftStore.subscribe(() => onChange()),
    () => selector(bookingDraftStore.getSnapshot()),
  );
}

export const useBookingDraftStore = Object.assign(useBookingDraftStoreHook, {
  getState: () => bookingDraftStore.getSnapshot(),
  subscribe: (listener: (state: BookingDraftState, previous: BookingDraftState) => void) => bookingDraftStore.subscribe(listener),
});
