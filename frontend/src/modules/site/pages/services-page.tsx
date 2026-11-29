import React, { useEffect } from 'react';

import { useServicesPage } from '@/modules/site/hooks/use-services-page';

import { EmptyState } from '@/shared/components/empty-state';
import { ErrorState } from '@/shared/components/error-state';
import { PageHeader } from '@/shared/components/page-header';
import { RenderComponent } from '@/shared/components/render-component';
import { ServiceCard } from '@/shared/components/service-card';
import { formatDuration } from '@/shared/lib/format';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Skeleton } from '@/shared/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/shared/ui/tabs';

import { ArrowRight, Search } from 'lucide-react';
import { Observer } from 'mobx-react-lite';

export default function ServicesPage() {
  const store = useServicesPage();

  useEffect(() => {
    document.title = 'Serviços | Barbearia';
    let description = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (!description) {
      description = document.createElement('meta');
      description.name = 'description';
      document.head.append(description);
    }
    description.content = 'Conheça os serviços, durações e valores da Barbearia.';
  }, []);
  return (
    <div className="space-y-7">
      <PageHeader eyebrow="Nosso menu" title="Serviços" description="Escolha o cuidado ideal para você. As durações e os valores ajudam a planejar sua visita." />

      <div className="relative max-w-xl">
        <label htmlFor="service-search" className="sr-only">
          Buscar serviço
        </label>
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <Observer>
          {() => <Input id="service-search" type="search" value={store.search} onChange={(event) => store.setSearch(event.target.value)} placeholder="Buscar por serviço" className="min-h-11 pl-10" />}
        </Observer>
      </div>

      <Observer>
        {() => (
          <RenderComponent condition={store.isPending}>
            <div className="space-y-5">
              <div className="flex gap-2 overflow-hidden">
                {store.categoryTabs.map(({ category }) => (
                  <Skeleton key={category} className="h-11 w-28 shrink-0" />
                ))}
              </div>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: 6 }, (_, index) => (
                  <div key={index} className="space-y-3">
                    <Skeleton className="h-36 rounded-xl" />
                    <Skeleton className="h-11 rounded-md" />
                  </div>
                ))}
              </div>
            </div>
          </RenderComponent>
        )}
      </Observer>

      <Observer>
        {() => (
          <RenderComponent condition={store.isError}>
            <ErrorState description="Não foi possível carregar os serviços agora." onRetry={() => store.refetch()} />
          </RenderComponent>
        )}
      </Observer>

      <Observer>
        {() => (
          <RenderComponent condition={store.hasNoServices}>
            <EmptyState title="Nenhum serviço disponível" description="Volte em outro momento para conferir nosso menu." />
          </RenderComponent>
        )}
      </Observer>

      <Observer>
        {() => (
          <RenderComponent condition={!store.hasNoServices}>
            <Tabs value={store.activeCategory} onValueChange={(value) => store.setActiveCategory(value)}>
              <TabsList aria-label="Categorias de serviços" className="grid h-auto w-full grid-cols-2 justify-start gap-2 bg-transparent p-0 sm:grid-cols-3 lg:grid-cols-5">
                {store.categoryTabs.map(({ category, count }) => (
                  <TabsTrigger
                    key={category}
                    value={category}
                    className="h-11 min-h-11 rounded-full border border-border px-4 data-[state=active]:border-primary data-[state=active]:bg-primary/10 data-[state=active]:text-foreground"
                  >
                    {category}
                    <span className="ml-1 text-xs text-muted-foreground">{count}</span>
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>

            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground" aria-live="polite">
                {store.resultsLabel}
              </p>
              <p className="hidden text-xs text-muted-foreground sm:block">Valores a partir do menor preço entre os profissionais.</p>
            </div>

            <RenderComponent condition={store.displayServices.length === 0}>
              <EmptyState title="Nenhum serviço encontrado" description={store.emptyDescription} />
            </RenderComponent>

            <RenderComponent condition={store.displayServices.length > 0}>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {store.displayServices.map(({ service, priceCaption, priceCents }) => (
                  <article key={service.id} className="h-full">
                    <ServiceCard
                      name={service.name}
                      priceCents={priceCents}
                      priceCaption={priceCaption}
                      description={service.description}
                      durationMinutes={service.durationMin}
                      footer={
                        <React.Fragment>
                          <span className="text-sm text-muted-foreground">{formatDuration(service.durationMin)}</span>
                          <Button className="min-h-11 gap-2" onClick={() => store.startBooking(service.id)}>
                            Agendar <ArrowRight className="size-4" aria-hidden="true" />
                          </Button>
                        </React.Fragment>
                      }
                    />
                  </article>
                ))}
              </div>
            </RenderComponent>
          </RenderComponent>
        )}
      </Observer>
    </div>
  );
}
