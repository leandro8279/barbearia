import { useEffect } from 'react';

import { BookingSummaryFooter } from '@/modules/booking/components/booking-summary-footer';
import { ServiceOption } from '@/modules/booking/components/service-option';
import { useServicesStepPage } from '@/modules/booking/hooks/use-services-step-page';

import { EmptyState } from '@/shared/components/empty-state';
import { ErrorState } from '@/shared/components/error-state';
import { PageHeader } from '@/shared/components/page-header';
import { RenderComponent } from '@/shared/components/render-component';
import { Skeleton } from '@/shared/ui/skeleton';

import { Observer } from 'mobx-react-lite';

export default function ServicesStepPage() {
  const store = useServicesStepPage();

  useEffect(() => {
    document.title = 'Escolher serviços | Barbearia';
    let description = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (!description) {
      description = document.createElement('meta');
      description.name = 'description';
      document.head.append(description);
    }
    description.content = 'Escolha os serviços para seu agendamento e confira o valor estimado.';
  }, []);

  return (
    <div className="space-y-7">
      <PageHeader eyebrow="Etapa 1 de 4" title="Escolha seus serviços" description="Selecione até quatro serviços. O valor e o tempo finais podem variar conforme o profissional." />

      <Observer>
        {() => (
          <RenderComponent condition={store.isPending}>
            <div className="space-y-6" aria-label="Carregando serviços">
              {[0, 1].map((group) => (
                <section key={group} className="space-y-3">
                  <Skeleton className="h-7 w-40" />
                  <div className="grid gap-4 sm:grid-cols-2">
                    {[0, 1].map((item) => (
                      <Skeleton key={item} className="h-32 rounded-xl" />
                    ))}
                  </div>
                </section>
              ))}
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
          <RenderComponent condition={store.isEmpty}>
            <EmptyState title="Nenhum serviço disponível" description="Volte em outro momento para conferir as opções de agendamento." />
          </RenderComponent>
        )}
      </Observer>

      <Observer>
        {() => (
          <RenderComponent condition={store.isSuccess}>
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {store.selectedCount} de 4 serviços selecionados
            </p>

            <div className="space-y-8">
              {store.categoryGroups.map((category) => (
                <section key={category.id} aria-labelledby={`service-category-${category.id}`} className="space-y-3">
                  <h2 id={`service-category-${category.id}`} className="font-heading text-xl font-semibold">
                    {category.name}
                  </h2>
                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {category.services.map((service) => (
                      <ServiceOption key={service.id} service={service} inputId={`service-${service.id}`} {...store.serviceOption(service)} onToggle={() => store.toggleService(service.id)} />
                    ))}
                  </div>
                </section>
              ))}
            </div>

            <RenderComponent condition={store.suggestedServices.length > 0}>
              <section aria-labelledby="suggested-services-title" className="space-y-3 rounded-xl border border-border bg-card/60 p-4 sm:p-5">
                <div>
                  <h2 id="suggested-services-title" className="font-heading text-xl font-semibold">
                    Adicionais sugeridos
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">Você pode incluir um cuidado extra na mesma reserva.</p>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  {store.suggestedServices.map((service) => (
                    <ServiceOption key={service.id} service={service} inputId={`suggested-service-${service.id}`} {...store.serviceOption(service)} onToggle={() => store.toggleService(service.id)} />
                  ))}
                </div>
              </section>
            </RenderComponent>

            <RenderComponent condition={!store.canContinue}>
              <p className="text-sm text-muted-foreground">Selecione ao menos um serviço para continuar.</p>
            </RenderComponent>
          </RenderComponent>
        )}
      </Observer>

      <Observer>{() => <BookingSummaryFooter actionLabel="Continuar" disabled={!store.canContinue} onContinue={() => store.continueBooking()} />}</Observer>
    </div>
  );
}
