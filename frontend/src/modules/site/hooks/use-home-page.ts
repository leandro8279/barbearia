import { useState } from 'react';

import { HomePageStore } from '@/modules/site/stores/home-page.store';

import { useLocation } from 'wouter';

export function useHomePage() {
  const [, navigate] = useLocation();
  const [store] = useState(() => new HomePageStore(navigate));
  return store;
}
