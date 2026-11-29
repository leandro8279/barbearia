import { getPublicServiceCatalog, PublicService } from '@/modules/site/api/services';

import { MobxQuery } from '@/shared/lib/query';
import { useBookingDraftStore } from '@/shared/stores/booking-draft-store';

import { makeAutoObservable, observableRef, reaction, runInAction } from 'mobx';

const MAX_SERVICES = 4;

type Catalog = Awaited<ReturnType<typeof getPublicServiceCatalog>>;
type ServicesStepPageStoreExclude = 'catalogQuery' | 'navigate' | 'handledPreselection';

function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export class ServicesStepPageStore {
  selectedServiceIds: string[] = useBookingDraftStore.getState().serviceIds;
  search = '';

  private handledPreselection = '';
  private readonly catalogQuery = new MobxQuery<Catalog>();
  private readonly navigate: (path: string) => void;

  constructor(navigate: (path: string) => void) {
    this.navigate = navigate;
    makeAutoObservable<ServicesStepPageStore, ServicesStepPageStoreExclude>(
      this,
      { catalogQuery: false, navigate: false, handledPreselection: false, selectedServiceIds: observableRef },
      { autoBind: true },
    );
  }

  // ---------- Query ----------
  private get catalogResult() {
    return this.catalogQuery.query({ queryKey: ['service-catalog', { scope: 'public-site' }], queryFn: () => getPublicServiceCatalog() });
  }

  // ---------- Estados ----------
  get isPending() {
    return this.catalogResult.isPending;
  }

  get isError() {
    return this.catalogResult.isError;
  }

  get isSuccess() {
    return this.catalogResult.isSuccess && this.services.length > 0;
  }

  get isEmpty() {
    return this.catalogResult.isSuccess && this.services.length === 0;
  }

  // ---------- Dados derivados ----------
  private get services() {
    return this.catalogResult.data?.services ?? [];
  }

  private get pricesByService() {
    return new Map((this.catalogResult.data?.prices ?? []).map((item) => [item.serviceId, item]));
  }

  get selectedCount() {
    return this.selectedServiceIds.length;
  }

  get canContinue() {
    return this.selectedCount > 0 && this.selectedCount <= MAX_SERVICES;
  }

  get categoryGroups() {
    return (this.catalogResult.data?.categories ?? [])
      .map((category) => ({ ...category, services: this.services.filter((service) => service.categoryId === category.id) }))
      .filter((category) => category.services.length > 0);
  }

  get suggestedServices() {
    return this.services.filter((service) => normalize(service.name).includes('sobrancelha')).slice(0, 3);
  }

  serviceOption(service: PublicService) {
    const price = this.pricesByService.get(service.id);
    const selected = this.selectedServiceIds.includes(String(service.id));
    return {
      selected,
      disabled: !selected && this.selectedCount >= MAX_SERVICES,
      price: price?.price ?? service.price,
      priceCaption: price?.variesByBarber ? 'A partir de' : undefined,
    };
  }

  // ---------- Actions ----------
  setSearch(search: string) {
    this.search = search;
  }

  refetch() {
    void this.catalogResult.refetch();
  }

  toggleService(serviceId: number) {
    const key = String(serviceId);
    const draft = useBookingDraftStore.getState();
    if (this.selectedServiceIds.includes(key)) {
      draft.setServiceIds(this.selectedServiceIds.filter((id) => id !== key));
      return;
    }
    if (this.selectedCount >= MAX_SERVICES) return;
    draft.setServiceIds([...this.selectedServiceIds, key]);
  }

  continueBooking() {
    if (!this.canContinue) return;
    useBookingDraftStore.getState().setStep('barber');
    this.navigate('/agendar/profissional');
  }

  // Liga o espelho do Zustand e a pré-seleção por URL (?servico= / ?serviceId=); devolve o disposer.
  start() {
    const sync = (ids: string[]) => runInAction(() => (this.selectedServiceIds = ids));
    sync(useBookingDraftStore.getState().serviceIds);
    const unsubscribe = useBookingDraftStore.subscribe((state) => sync(state.serviceIds));
    const dispose = reaction(
      () => [this.catalogResult.data, this.search] as const,
      ([catalog, search]) => this.applyPreselection(catalog, search),
      { fireImmediately: true },
    );
    return () => {
      unsubscribe();
      dispose();
    };
  }

  private applyPreselection(catalog: Catalog | undefined, search: string) {
    if (!catalog) return;
    const params = new URLSearchParams(search);
    const slug = params.get('servico');
    const serviceId = params.get('serviceId');
    const signature =
      slug ? `slug:${slug}`
      : serviceId ? `id:${serviceId}`
      : '';
    if (!signature) {
      this.handledPreselection = '';
      return;
    }
    if (this.handledPreselection === signature) return;
    this.handledPreselection = signature;

    const service = slug ? catalog.services.find((item) => item.slug === slug) : catalog.services.find((item) => item.id === Number(serviceId));
    if (service) useBookingDraftStore.getState().setServiceIds([String(service.id)]);
  }
}
