import { useHomePage } from '@/modules/site/hooks/use-home-page';

import { EmptyState } from '@/shared/components/empty-state';
import { ErrorState } from '@/shared/components/error-state';
import { RenderComponent } from '@/shared/components/render-component';
import { ServiceCard } from '@/shared/components/service-card';
import { formatDuration } from '@/shared/lib/format';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardFooter } from '@/shared/ui/card';
import { Skeleton } from '@/shared/ui/skeleton';

import { ArrowRight, ArrowUpRight, Clock3, MapPin, MessageCircle, Scissors } from 'lucide-react';
import { Observer } from 'mobx-react-lite';
import { Link } from 'wouter';

interface ContactAndHoursProps {
  address?: string;
  mapUrl: string | null;
  whatsappUrl: string | null;
  hoursRows: Array<{ value: number; label: string; hours: string }>;
  holidays: Array<{ date: string; name: string; dateLabel: string; isClosed: boolean; hours: string }>;
  isLoading: boolean;
  isError: boolean;
  retry: () => void;
}

function ContactAndHours(props: ContactAndHoursProps) {
  const { holidays, hoursRows, isError, isLoading, mapUrl, retry, whatsappUrl, address } = props;

  return (
    <section id="visite" className="scroll-mt-24 grid gap-5 lg:grid-cols-[1.05fr_0.95fr]">
      <Card className="overflow-hidden border-border/80 bg-card">
        <CardContent className="p-6 sm:p-8">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Sua próxima visita</p>
          <h2 className="mt-2 text-3xl font-semibold">Estamos por aqui.</h2>
          <p className="mt-2 max-w-xl text-muted-foreground">Passe para renovar o visual ou fale com a gente para tirar suas dúvidas.</p>

          <RenderComponent condition={isLoading}>
            <div className="mt-7 space-y-3" aria-label="Carregando endereço">
              <Skeleton className="h-6 w-4/5" />
              <Skeleton className="h-11 w-40" />
            </div>
          </RenderComponent>

          <RenderComponent condition={isError}>
            <div className="mt-7">
              <ErrorState description="Não foi possível carregar o endereço." onRetry={retry} />
            </div>
          </RenderComponent>
          <RenderComponent condition={!isLoading && !isError}>
            <div className="mt-7 flex items-start gap-3">
              <MapPin className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
              <address className="not-italic leading-6">{address || 'Endereço não informado'}</address>
            </div>

            <RenderComponent condition={mapUrl}>
              <Button asChild variant="outline" className="mt-4 min-h-11 gap-2">
                <a href={mapUrl || ''} target="_blank" rel="noreferrer">
                  Como chegar <ArrowUpRight className="size-4" aria-hidden="true" />
                </a>
              </Button>
            </RenderComponent>
          </RenderComponent>

          <RenderComponent condition={whatsappUrl}>
            <div className="mt-6 border-t border-border pt-5">
              <Button asChild className="min-h-11 gap-2">
                <a href={whatsappUrl || ''} target="_blank" rel="noreferrer">
                  <MessageCircle className="size-4" aria-hidden="true" /> Falar pelo WhatsApp
                </a>
              </Button>
            </div>
          </RenderComponent>
        </CardContent>
      </Card>

      <Card className="border-border/80 bg-card">
        <CardContent className="p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Clock3 className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Funcionamento</p>
              <h2 className="mt-1 text-2xl font-semibold">Horários da semana</h2>
            </div>
          </div>

          <RenderComponent condition={isLoading}>
            <div className="mt-6 space-y-3" aria-label="Carregando horários">
              {[0, 1, 2, 3, 4].map((index) => (
                <Skeleton key={index} className="h-5 w-full" />
              ))}
            </div>
          </RenderComponent>
          <RenderComponent condition={isError}>
            <p className="mt-6 text-sm text-muted-foreground">Horários indisponíveis no momento.</p>
          </RenderComponent>
          <RenderComponent condition={!isLoading && isLoading}>
            <RenderComponent condition={hoursRows.length}>
              <ul className="mt-6 divide-y divide-border">
                {hoursRows.map((day) => (
                  <li key={day.value} className="flex items-center justify-between gap-4 py-3 text-sm">
                    <span className="text-muted-foreground">{day.label}</span>
                    <span className="text-right font-medium">{day.hours}</span>
                  </li>
                ))}
              </ul>
            </RenderComponent>
          </RenderComponent>

          <p className="mt-6 text-sm text-muted-foreground">Horários não informados.</p>

          <RenderComponent condition={holidays.length > 0}>
            <section aria-labelledby="special-hours-heading" className="mt-6 border-t border-border pt-5">
              <h3 id="special-hours-heading" className="text-base font-semibold">
                Feriados e datas especiais
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">Confira as exceções aos horários semanais.</p>
              <ul className="mt-3 space-y-2">
                {holidays.map((holiday) => (
                  <li key={holiday.date} className="flex flex-col gap-1 rounded-lg bg-muted/40 p-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                    <div className="min-w-0">
                      <time dateTime={holiday.date} className="text-sm text-muted-foreground">
                        {holiday.dateLabel}
                      </time>
                      <p className="break-words font-medium">{holiday.name}</p>
                    </div>
                    <Badge variant={holiday.isClosed ? 'destructive' : 'secondary'} className="min-h-7 w-fit shrink-0 px-2.5">
                      {holiday.isClosed ? 'Fechado' : holiday.hours}
                    </Badge>
                  </li>
                ))}
              </ul>
            </section>
          </RenderComponent>
        </CardContent>
      </Card>
    </section>
  );
}

export default function HomePage() {
  const store = useHomePage();

  return (
    <div className="space-y-16 pb-8 sm:space-y-20">
      <section className="relative isolate overflow-hidden rounded-2xl border border-primary/15 bg-[#11110f] px-6 py-12 shadow-panel sm:px-10 sm:py-16 lg:px-16 lg:py-20">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_78%_18%,rgba(213,164,75,0.17),transparent_42%),linear-gradient(115deg,transparent_50%,rgba(255,255,255,0.025))]" />
        <div className="absolute -right-8 -top-12 -z-10 hidden size-80 rounded-full border border-primary/10 lg:block" />
        <div className="absolute -right-1 top-3 -z-10 hidden size-64 rounded-full border border-primary/10 lg:block" />
        <div className="max-w-3xl">
          <p className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-hero-accent">
            <Scissors className="size-3.5" aria-hidden="true" />
            <Observer>{() => <span className="max-w-64 truncate">{store.unitName}</span>}</Observer>
          </p>
          <h1 className="mt-6 max-w-3xl text-5xl font-semibold leading-[1.06] tracking-wide text-white sm:text-6xl lg:text-7xl">
            Seu estilo começa <span className="text-hero-accent">aqui.</span>
          </h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-stone-300 sm:text-lg">
            Bons cortes, bons momentos e atendimento feito para você. Escolha seu serviço e reserve seu horário em poucos passos.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button onClick={() => store.startBooking()} className="min-h-12 gap-2 px-6 text-base shadow-gold">
              Agendar horário <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
            <Button asChild variant="outline" className="min-h-12 border-white/20 bg-white/5 px-6 text-white hover:bg-white/10 hover:text-white">
              <Link href="/servicos">Conhecer serviços</Link>
            </Button>
          </div>
          <div className="mt-10 flex flex-wrap gap-x-7 gap-y-3 text-sm text-stone-300">
            <span className="inline-flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-primary" />
              Agendamento online
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-primary" />
              Atendimento com hora marcada
            </span>
          </div>
        </div>
      </section>

      <section aria-labelledby="services-heading">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Escolha o seu próximo visual</p>
            <h2 id="services-heading" className="mt-1 text-3xl font-semibold sm:text-4xl">
              Serviços em destaque
            </h2>
          </div>
          <Button asChild variant="ghost" className="min-h-11 gap-2">
            <Link href="/servicos">
              Ver todos <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>

        <Observer>
          {() => (
            <RenderComponent condition={store.isCatalogPending}>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-label="Carregando serviços em destaque">
                {Array.from({ length: 3 }, (_, index) => (
                  <Skeleton key={index} className="h-44 rounded-xl" />
                ))}
              </div>
            </RenderComponent>
          )}
        </Observer>

        <Observer>
          {() => (
            <RenderComponent condition={store.isCatalogError}>
              <ErrorState description="Não foi possível carregar os serviços em destaque." onRetry={() => store.refetchCatalog()} />
            </RenderComponent>
          )}
        </Observer>

        <Observer>
          {() => (
            <RenderComponent condition={store.isCatalogSuccess}>
              <RenderComponent condition={store.featuredServices.length === 0}>
                <EmptyState title="Serviços em destaque em breve" description="Enquanto isso, confira nosso menu completo." actionLabel="Ver serviços" onAction={() => store.goTo('/servicos')} />
              </RenderComponent>

              <RenderComponent condition={store.featuredServices.length > 0}>
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {store.featuredServices.map((service) => (
                    <article key={service.id} className="h-full">
                      <ServiceCard
                        name={service.name}
                        description={service.description}
                        durationMinutes={service.durationMin}
                        priceCents={service.priceCents}
                        priceCaption={service.priceCaption}
                        footer={
                          <>
                            <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                              <Clock3 className="size-4" aria-hidden="true" /> {formatDuration(service.durationMin)}
                            </span>
                            <Button onClick={() => store.startBooking(service.id)} className="min-h-11">
                              Agendar
                            </Button>
                          </>
                        }
                      />
                    </article>
                  ))}
                </div>
              </RenderComponent>
            </RenderComponent>
          )}
        </Observer>
      </section>

      <section aria-labelledby="team-heading">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Mãos experientes, atenção aos detalhes</p>
            <h2 id="team-heading" className="mt-1 text-3xl font-semibold sm:text-4xl">
              Quem cuida do seu estilo
            </h2>
          </div>
          <Button asChild variant="ghost" className="min-h-11 gap-2">
            <Link href="/barbeiros">
              Conhecer a equipe <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>

        <Observer>
          {() => (
            <RenderComponent condition={store.isBarbersPending}>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-label="Carregando profissionais">
                {Array.from({ length: 3 }, (_, index) => (
                  <Skeleton key={index} className="h-40 rounded-xl" />
                ))}
              </div>
            </RenderComponent>
          )}
        </Observer>

        <Observer>
          {() => (
            <RenderComponent condition={store.isBarbersError}>
              <ErrorState description="Não foi possível carregar a equipe agora." onRetry={() => store.refetchBarbers()} />
            </RenderComponent>
          )}
        </Observer>

        <Observer>
          {() => (
            <RenderComponent condition={store.isBarbersSuccess}>
              <RenderComponent condition={store.barbers.length === 0}>
                <EmptyState title="Equipe em atualização" description="Volte em breve para conhecer nossos profissionais." />
              </RenderComponent>

              <RenderComponent condition={store.barbers.length > 0}>
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {store.barbers.map((barber) => (
                    <article key={barber.id} className="h-full">
                      <Card className="h-full overflow-hidden border-border/80 bg-card">
                        <div className="aspect-[16/10] overflow-hidden bg-secondary">
                          <RenderComponent condition={barber.photo}>
                            <img
                              src={barber.photo || ''}
                              alt={`Foto de ${barber.name}`}
                              width={480}
                              height={300}
                              loading="lazy"
                              decoding="async"
                              className="size-full object-cover transition-transform duration-300 hover:scale-[1.03]"
                            />
                          </RenderComponent>

                          <RenderComponent condition={!barber.photo}>
                            <div className="flex size-full items-center justify-center bg-[radial-gradient(circle_at_center,hsl(var(--primary)/0.16),transparent_58%)] text-primary">
                              <Scissors className="size-12" aria-hidden="true" />
                            </div>
                          </RenderComponent>
                        </div>
                        <CardContent className="space-y-3 pt-5">
                          <h3 className="text-xl font-semibold">{barber.name}</h3>

                          <RenderComponent condition={barber.specialties.length > 0}>
                            <div className="flex flex-wrap gap-1.5" aria-label={`Especialidades de ${barber.name}`}>
                              {barber.specialties.slice(0, 3).map((specialty) => (
                                <Badge key={specialty} variant="secondary" className="rounded-full font-normal">
                                  {specialty}
                                </Badge>
                              ))}
                            </div>
                          </RenderComponent>
                        </CardContent>
                        <CardFooter className="mt-auto justify-end border-t pt-4">
                          <Button asChild variant="outline" className="min-h-11 gap-2">
                            <Link href="/barbeiros">
                              Ver equipe <ArrowRight className="size-4" aria-hidden="true" />
                            </Link>
                          </Button>
                        </CardFooter>
                      </Card>
                    </article>
                  ))}
                </div>
              </RenderComponent>
            </RenderComponent>
          )}
        </Observer>
      </section>

      <Observer>
        {() => (
          <ContactAndHours
            address={store.address}
            mapUrl={store.mapUrl}
            whatsappUrl={store.whatsappUrl}
            hoursRows={store.hoursRows}
            holidays={store.upcomingHolidays}
            isLoading={store.isUnitPending}
            isError={store.isUnitError}
            retry={() => store.refetchUnit()}
          />
        )}
      </Observer>
    </div>
  );
}
