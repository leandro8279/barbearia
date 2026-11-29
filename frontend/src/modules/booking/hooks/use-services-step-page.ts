import { useEffect, useState } from 'react';

import { ServicesStepPageStore } from '@/modules/booking/stores/services-step-page.store';

import { useLocation, useSearch } from 'wouter';

export function useServicesStepPage() {
  const [, navigate] = useLocation();
  const search = useSearch();
  const [store] = useState(() => new ServicesStepPageStore(navigate));

  useEffect(() => store.start(), [store]);
  useEffect(() => store.setSearch(search), [store, search]);

  return store;
}
