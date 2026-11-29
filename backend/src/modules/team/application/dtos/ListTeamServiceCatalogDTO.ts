import type { Service } from '@/modules/catalog/domain/entities/Service';

export interface TeamServiceCatalogItemDTO {
  serviceId: string;
  name: string;
  durationMin: number | null;
  defaultDurationMin: number;
  price: number | null; // centavos
  defaultPrice: number; // centavos
  commissionPct: number | null;
  defaultCommissionPct: number;
  assigned: boolean;
}

export type ListTeamServiceCatalogResponseDTO = TeamServiceCatalogItemDTO[];

export function toTeamServiceCatalogItem(service: Service): TeamServiceCatalogItemDTO {
  return {
    serviceId: service.id,
    name: service.name,
    durationMin: null,
    defaultDurationMin: service.durationMin,
    price: null,
    defaultPrice: service.price,
    commissionPct: null,
    defaultCommissionPct: service.commissionPct,
    assigned: true,
  };
}

export function toListTeamServiceCatalogResponse(services: Service[]): ListTeamServiceCatalogResponseDTO {
  return services.map(toTeamServiceCatalogItem).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
}
