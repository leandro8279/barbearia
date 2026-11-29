import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';

import { zodResolver } from '@hookform/resolvers/zod';

import { bookingReviewSchema, BookingReviewValues } from '@/modules/booking/schemas/booking-review.schema';
import { ReviewPaymentStepPageStore } from '@/modules/booking/stores/review-payment-step-page.store';

import { useLocation } from 'wouter';

export function useReviewPaymentStepPage() {
  const [, navigate] = useLocation();
  const form = useForm<BookingReviewValues>({ resolver: zodResolver(bookingReviewSchema), defaultValues: { policyAccepted: false } });
  const [store] = useState(() => new ReviewPaymentStepPageStore({ navigate, form }));

  // Apenas ciclo de vida (assina/limpa Zustand, timer e reactions). Sem dados.
  useEffect(() => store.connect(), [store]);

  return store;
}
