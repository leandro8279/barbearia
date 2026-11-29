import React, { useEffect } from 'react';

import { useBarbersPage } from '@/modules/site/hooks/use-barbers-page';

import { BarberCard } from '@/shared/components/barber-card';
import { EmptyState } from '@/shared/components/empty-state';
import { ErrorState } from '@/shared/components/error-state';
import { PageHeader } from '@/shared/components/page-header';
import { RenderComponent } from '@/shared/components/render-component';
import { Button } from '@/shared/ui/button';
import { Skeleton } from '@/shared/ui/skeleton';

import { ArrowRight } from 'lucide-react';
import { Observer } from 'mobx-react-lite';

export default function BarbersPage() {
  const store = useBarbersPage();

  useEffect(() => {
    document.title = 'Profissionais | Barbearia';
    let description = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (!description) {
      description = document.createElement('meta');
      description.name = 'description';
      document.head.append(description);
    }
    description.content = 'Conheça os profissionais da Barbearia e confira seus próximos horários.';
  }, []);
  return (
    <React.Fragment>
      <div className="space-y-7">
        <PageHeader eyebrow="Quem cuida do seu estilo" title="Nossa equipe" description="Conheça nossos profissionais e encontre um horário para sua próxima visita." />

        <Observer>
          {() => (
            <RenderComponent condition={store.isPending}>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Carregando profissionais">
                {Array.from({ length: 6 }, (_, index) => (
                  <Skeleton key={index} className="h-48 rounded-xl" />
                ))}
              </div>
            </RenderComponent>
          )}
        </Observer>

        <Observer>
          {() => (
            <RenderComponent condition={store.isError}>
              <ErrorState description="Não foi possível carregar a equipe agora." onRetry={() => store.refetch()} />
            </RenderComponent>
          )}
        </Observer>

        <Observer>
          {() => (
            <RenderComponent condition={store.isSuccess}>
              <RenderComponent condition={store.isEmpty}>
                <EmptyState title="Nenhum profissional disponível" description="Volte em outro momento para conhecer nossa equipe." />
              </RenderComponent>

              <RenderComponent condition={!store.isEmpty}>
                <section aria-label="Filtrar por especialidade">
                  <h2 className="mb-3 text-sm font-semibold">Filtrar por especialidade</h2>
                  <div className="flex flex-wrap gap-2">
                    {store.specialtyOptions.map((option) => (
                      <Button
                        key={option.label}
                        type="button"
                        variant={option.selected ? 'default' : 'outline'}
                        aria-pressed={option.selected}
                        className="min-h-11 rounded-full px-4"
                        onClick={() => store.setSpecialty(option.label)}
                      >
                        {option.label}
                      </Button>
                    ))}
                  </div>
                </section>

                <RenderComponent condition={store.hasNoFilteredBarbers}>
                  <EmptyState title="Nenhum profissional nesta especialidade" description="Escolha outra especialidade para ver mais profissionais." />
                </RenderComponent>

                <RenderComponent condition={!store.hasNoFilteredBarbers}>
                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {store.cards.map((card) => {
                      return (
                        <BarberCard
                          key={card.id}
                          name={card.name}
                          photoUrl={card.photoUrl}
                          specialties={card.specialties}
                          availabilityText={card.availabilityText}
                          footer={
                            <div className="flex w-full items-center justify-between gap-3">
                              <RenderComponent condition={card.availabilityError}>
                                <Button type="button" variant="ghost" className="min-h-11 px-2" onClick={() => store.refetchAvailability(card.id)}>
                                  Tentar novamente
                                </Button>
                              </RenderComponent>

                              <RenderComponent condition={!card.availabilityError}>
                                <span aria-hidden="true" />
                              </RenderComponent>

                              <Button type="button" className="min-h-11 gap-2" onClick={() => store.startBooking(card.id)}>
                                Agendar <ArrowRight className="size-4" aria-hidden="true" />
                              </Button>
                            </div>
                          }
                        />
                      );
                    })}
                  </div>
                </RenderComponent>
              </RenderComponent>
            </RenderComponent>
          )}
        </Observer>
      </div>
    </React.Fragment>
  );
}
