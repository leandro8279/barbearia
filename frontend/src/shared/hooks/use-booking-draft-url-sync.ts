/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useRef, useState } from 'react';

import { reaction } from 'mobx';
import { useLocation } from 'wouter';

import { bookingDraftStore, BookingStep } from '../stores/booking-draft.store';

const stepPaths: Record<BookingStep, string> = { services: '/agendar', barber: '/agendar/profissional', slot: '/agendar/horario', details: '/agendar/dados', review: '/agendar/revisao' };

const pathSteps = Object.fromEntries(Object.entries(stepPaths).map(([step, path]) => [path, step as BookingStep])) as Record<string, BookingStep>;

export function useBookingDraftUrlSync(): void {
  const [location, navigate] = useLocation();
  const lastLocation = useRef(location);
  const [ready, setReady] = useState(false);
  const lastStep = useRef(bookingDraftStore.step);

  const [step, setStepState] = useState(bookingDraftStore.step);
  useEffect(() => reaction(() => bookingDraftStore.step, setStepState), []);

  useEffect(() => {
    if (!ready) {
      const stepFromUrl = pathSteps[location];
      if (stepFromUrl) {
        bookingDraftStore.setStep(stepFromUrl);
        lastStep.current = stepFromUrl;
      }
      lastLocation.current = location;

      return setReady(true);
    }

    if (location !== lastLocation.current) {
      const stepFromUrl = pathSteps[location];
      lastLocation.current = location;
      if (stepFromUrl && stepFromUrl !== step) {
        bookingDraftStore.setStep(stepFromUrl);
        lastStep.current = stepFromUrl;
      }
      return;
    }

    if (step !== lastStep.current) {
      const nextLocation = stepPaths[step];
      lastStep.current = step;
      lastLocation.current = nextLocation;
      navigate(nextLocation, { replace: true });
    }
  }, [location, navigate, ready, step]);
}
