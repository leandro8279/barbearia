import { useState } from 'react';

import { SlotStepPageStore } from '@/modules/booking/stores/slot-step-page.store';

import { useLocation } from 'wouter';

export function useSlotStepPage() {
  const [, navigate] = useLocation();
  const [store] = useState(() => new SlotStepPageStore(navigate));

  return store;
}
