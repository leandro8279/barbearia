import { useEffect } from 'react';

import { useContactPage } from '@/modules/site/hooks/use-contact-page';

import { EmptyState } from '@/shared/components/empty-state';
import { ErrorState } from '@/shared/components/error-state';
import { PageHeader } from '@/shared/components/page-header';
import { RenderComponent } from '@/shared/components/render-component';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import { Skeleton } from '@/shared/ui/skeleton';

import { Clock3, ExternalLink, MapPin, MessageCircle, Navigation, Phone } from 'lucide-react';
import { Observer } from 'mobx-react-lite';
import { Link } from 'wouter';

export default function ContactPage() {
  const store = useContactPage();

  useEffect(() => {
    document.title = 'Contato e horários | Barbearia';
    let description = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (!description) {
      description = document.createElement('meta');
      description.name = 'description';
      document.head.append(description);
    }
    description.content = 'Encontre a Barbearia, confira os horários de funcionamento e fale com a equipe.';
  }, []);

  return (
    <div className="space-y-7">
      <PageHeader eyebrow="Estamos por aqui" title="Contato e horários" description="Planeje sua visita, fale com a equipe ou veja como chegar até a unidade." />

      <Observer>
        {() => (
          <RenderComponent condition={store.isPending}>
            <div className="grid gap-5 lg:grid-cols-2" aria-label="Carregando informações de contato">
              <Skeleton className="h-[26rem] rounded-xl" />
              <Skeleton className="h-[26rem] rounded-xl" />
            </div>
          </RenderComponent>
        )}
      </Observer>

      <Observer>
        {() => (
          <RenderComponent condition={store.showError}>
            <ErrorState description="Não foi possível carregar os dados da unidade agora." onRetry={() => store.refetch()} />
          </RenderComponent>
        )}
      </Observer>

      <Observer>
        {() => (
          <RenderComponent condition={store.showEmpty}>
            <EmptyState title="Dados da unidade indisponíveis" description="As informações de contato ainda não foram cadastradas." />
          </RenderComponent>
        )}
      </Observer>

      <Observer>
        {() => (
          <RenderComponent condition={store.showSuccess}>
            <>
              <div className="grid items-start gap-5 lg:grid-cols-[0.95fr_1.05fr]">
                <Card className="h-full">
                  <CardHeader>
                    <CardTitle className="text-xl">Onde estamos</CardTitle>
                    <CardDescription>{store.unitName}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-5">
                    <div className="flex items-start gap-3">
                      <MapPin className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
                      <address className="not-italic leading-6">{store.address || 'Endereço não informado'}</address>
                    </div>

                    <div className="grid gap-2 sm:grid-cols-2">
                      <RenderComponent condition={store.phoneHref}>
                        <Button asChild variant="outline" className="min-h-11 justify-start">
                          <a href={store.phoneHref ?? ''}>
                            <Phone aria-hidden="true" /> {store.phone}
                          </a>
                        </Button>
                      </RenderComponent>

                      <RenderComponent condition={!store.phoneHref}>
                        <p className="text-sm text-muted-foreground">Telefone não informado</p>
                      </RenderComponent>

                      <RenderComponent condition={store.whatsappUrl}>
                        <Button asChild variant="outline" className="min-h-11 justify-start">
                          <a href={store.whatsappUrl ?? ''} target="_blank" rel="noreferrer">
                            <MessageCircle aria-hidden="true" /> WhatsApp
                          </a>
                        </Button>
                      </RenderComponent>

                      <RenderComponent condition={!store.whatsappUrl}>
                        <p className="text-sm text-muted-foreground">WhatsApp não informado</p>
                      </RenderComponent>
                    </div>

                    <div className="flex flex-wrap gap-2 border-t border-border pt-5">
                      <RenderComponent condition={store.mapsUrl}>
                        <Button asChild className="min-h-11 gap-2">
                          <a href={store.mapsUrl ?? ''} target="_blank" rel="noreferrer">
                            <Navigation aria-hidden="true" /> Como chegar <ExternalLink aria-hidden="true" />
                          </a>
                        </Button>
                      </RenderComponent>
                      <RenderComponent condition={!store.mapsUrl}>
                        <Button type="button" className="min-h-11 gap-2" disabled>
                          <Navigation aria-hidden="true" /> Endereço não informado
                        </Button>
                      </RenderComponent>
                      <Button asChild variant="outline" className="min-h-11">
                        <Link href="/agendar">Agendar</Link>
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                <Card className="h-full">
                  <CardHeader className="flex flex-row items-start justify-between gap-4">
                    <div>
                      <CardTitle className="flex items-center gap-2 text-xl">
                        <Clock3 className="size-5 text-primary" aria-hidden="true" /> Horários da semana
                      </CardTitle>
                      <CardDescription className="mt-2">Confira quando a unidade está aberta.</CardDescription>
                    </div>

                    <Badge variant={store.openNow ? 'default' : 'secondary'} className="min-h-7 shrink-0 gap-1.5 px-2.5">
                      <span className={`size-2 rounded-full ${store.openNow ? 'bg-current' : 'bg-muted-foreground'}`} aria-hidden="true" />
                      {store.openNow ? 'Aberto agora' : 'Fechado agora'}
                    </Badge>
                  </CardHeader>
                  <CardContent>
                    <ul className="divide-y divide-border">
                      {store.weekRows.map((day) => (
                        <li
                          key={day.weekday}
                          aria-current={day.isToday ? 'date' : undefined}
                          className={`flex flex-wrap items-center justify-between gap-2 py-3 text-sm ${day.isToday ? 'font-semibold text-foreground' : 'text-muted-foreground'}`}
                        >
                          <span className="flex items-center gap-2">
                            {day.label}
                            {day.isToday && (
                              <Badge variant="outline" className="text-[10px]">
                                Hoje
                              </Badge>
                            )}
                          </span>
                          <span className="text-right">{day.hours}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle className="text-xl">Comodidades</CardTitle>
                  <CardDescription>O que você encontra durante a visita.</CardDescription>
                </CardHeader>
                <CardContent>
                  <RenderComponent condition={store.amenities.length}>
                    <div className="flex flex-wrap gap-2">
                      {store.amenities.map((amenity) => (
                        <Badge key={amenity} variant="secondary" className="min-h-8 px-3">
                          {amenity}
                        </Badge>
                      ))}
                    </div>
                  </RenderComponent>

                  <RenderComponent condition={!store.amenities.length}>
                    <p className="text-sm text-muted-foreground">Comodidades não informadas.</p>
                  </RenderComponent>
                </CardContent>
              </Card>
            </>
          </RenderComponent>
        )}
      </Observer>
    </div>
  );
}
