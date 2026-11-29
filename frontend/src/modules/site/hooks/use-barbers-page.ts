import { useState } from 'react';

import { BarbersPageStore } from '@/modules/site/stores/barbers-page.store';

import { useLocation } from 'wouter';

export function useBarbersPage() {
  const [, navigate] = useLocation();
  const [store] = useState(() => new BarbersPageStore(navigate));
  return store;
}
