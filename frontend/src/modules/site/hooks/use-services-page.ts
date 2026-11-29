import { useState } from 'react';

import { ServicesPageStore } from '@/modules/site/stores/services-page.store';

import { useLocation } from 'wouter';

export function useServicesPage() {
  const [, navigate] = useLocation();
  const [store] = useState(() => new ServicesPageStore(navigate));
  return store;
}
