import { bookingDraftStore } from '@/shared/stores/booking-draft.store';

import { useLocation } from 'wouter';

import type { CustomerAppointment } from '@/modules/account/api/appointments';
export function useRepeatAppointment() {
  const [, navigate] = useLocation();

  return (appointment: CustomerAppointment) => {
    const serviceIds = appointment.items.map((item) => String(item.serviceId)).filter(Boolean);
    if (!serviceIds.length) return;
    bookingDraftStore.setServiceIds(serviceIds);
    bookingDraftStore.setBarberId(String(appointment.barberId));
    bookingDraftStore.setStep('services');
    navigate('/agendar');
  };
}
