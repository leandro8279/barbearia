import { useState } from 'react';

import { ContactPageStore } from '@/modules/site/stores/contact-page.store';

export function useContactPage() {
  const [store] = useState(() => new ContactPageStore());
  return store;
}
