import { getPublicServiceCatalog, PublicServiceCatalog } from '@/modules/site/api/services';

import { MobxQuery } from '@/shared/lib/query';
import { useBookingDraftStore } from '@/shared/stores/booking-draft-store';

import { makeAutoObservable } from 'mobx';

const categories = ['Cabelo', 'Barba', 'Corte + Barba', 'Estética', 'Infantil'] as const;
type DisplayCategory = (typeof categories)[number];

type ServicesPageStoreExclude = 'navigate' | 'catalogQuery';

function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function getDisplayCategory(serviceName: string, categorySlug: string): DisplayCategory {
  const name = normalize(serviceName);
  const slug = normalize(categorySlug);

  if (slug.includes('infantil') || name.includes('infantil') || name.includes('crianca')) return 'Infantil';
  if (name.includes('corte + barba') || name.includes('corte e barba') || (slug.includes('combo') && name.includes('barba'))) return 'Corte + Barba';
  if (slug.includes('barba') || name.includes('barba')) return 'Barba';
  if (slug.includes('cuidado') || slug.includes('estetica') || name.includes('sobrancelha')) return 'Estética';
  return 'Cabelo';
}

export class ServicesPageStore {
  activeCategory: DisplayCategory = 'Cabelo';
  search = '';

  private readonly navigate: (path: string) => void;
  private readonly catalogQuery = new MobxQuery<PublicServiceCatalog>();

  constructor(navigate: (path: string) => void) {
    this.navigate = navigate;
    makeAutoObservable<ServicesPageStore, ServicesPageStoreExclude>(this, { navigate: false, catalogQuery: false }, { autoBind: true });
  }

  // ---------- Query ----------
  private get catalog() {
    return this.catalogQuery.query({
      queryKey: ['services', { scope: 'public-catalog', featuredOnly: false }],
      queryFn: () => getPublicServiceCatalog(false),
      staleTime: 5 * 60 * 1000,
    });
  }

  // ---------- Estados ----------
  get isPending() {
    return this.catalog.isPending;
  }

  get isError() {
    return this.catalog.isError;
  }

  get hasNoServices() {
    return (this.catalog.data?.services.length ?? 0) === 0;
  }

  // ---------- Dados derivados ----------
  private get categoryNames() {
    return new Map(this.catalog.data?.categories.map((category) => [category.id, category.slug || category.name]) ?? []);
  }

  private get prices() {
    return new Map(this.catalog.data?.prices.map((price) => [price.serviceId, price]) ?? []);
  }

  private displayCategoryOf(service: PublicServiceCatalog['services'][number]) {
    return getDisplayCategory(service.name, this.categoryNames.get(service.categoryId) ?? '');
  }

  get categoryTabs() {
    const counts = new Map<DisplayCategory, number>(categories.map((category) => [category, 0]));
    for (const service of this.catalog.data?.services ?? []) {
      const category = this.displayCategoryOf(service);
      counts.set(category, (counts.get(category) ?? 0) + 1);
    }
    return categories.map((category) => ({ category, count: counts.get(category) ?? 0 }));
  }

  get displayServices() {
    const query = normalize(this.search.trim());
    return (this.catalog.data?.services ?? [])
      .filter((service) => {
        if (this.displayCategoryOf(service) !== this.activeCategory) return false;
        return !query || normalize(`${service.name} ${service.description}`).includes(query);
      })
      .map((service) => {
        const price = this.prices.get(service.id);
        return { service, priceCents: price?.price ?? service.price, priceCaption: price?.variesByBarber ? 'A partir de' : undefined };
      });
  }

  get resultsLabel() {
    const total = this.displayServices.length;
    const term = this.search.trim();
    return `${total} ${total === 1 ? 'serviço' : 'serviços'}${term ? ` encontrados para “${term}”` : ''}`;
  }

  get emptyDescription() {
    return this.search.trim() ? 'Tente outro termo ou escolha uma categoria diferente.' : 'Ainda não há serviços nesta categoria.';
  }

  // ---------- Actions ----------
  setActiveCategory(value: string) {
    const category = categories.find((item) => item === value);
    if (category) this.activeCategory = category;
  }

  setSearch(value: string) {
    this.search = value;
  }

  refetch() {
    void this.catalog.refetch();
  }

  startBooking(serviceId: number) {
    const draft = useBookingDraftStore.getState();
    draft.setServiceIds([String(serviceId)]);
    draft.setStep('services');
    this.navigate(`/agendar?serviceId=${serviceId}`);
  }
}
