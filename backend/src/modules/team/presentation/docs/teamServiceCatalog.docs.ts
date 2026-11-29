import type { ListTeamServiceCatalogResponseDTO } from '@/modules/team/application/dtos/ListTeamServiceCatalogDTO';

import { bearerAuth, errorContent, jsonContent, registry } from '@/shared/openapi/registry';
import { z } from '@/shared/openapi/zod';

const TeamServiceCatalogItemSchema = registry.register(
  'TeamServiceCatalogItem',
  z.object({
    serviceId: z.string().uuid().openapi({ example: '3f6c2a1e-8b7d-4c9a-9e2f-1a2b3c4d5e6f' }),
    name: z.string().openapi({ example: 'Corte masculino' }),
    durationMin: z
      .number()
      .int()
      .nullable()
      .openapi({ example: null, description: 'Duração específica do profissional; sempre null neste catálogo' }),
    defaultDurationMin: z.number().int().openapi({ example: 40 }),
    price: z.number().int().nullable().openapi({ example: null, description: 'Preço específico, em centavos; sempre null neste catálogo' }),
    defaultPrice: z.number().int().openapi({ example: 5000, description: 'Em centavos' }),
    commissionPct: z.number().nullable().openapi({ example: null, description: 'Comissão específica; sempre null neste catálogo' }),
    defaultCommissionPct: z.number().openapi({ example: 45 }),
    assigned: z.boolean().openapi({ example: true, description: 'Sempre true neste catálogo (nenhum profissional selecionado)' }),
  }),
);

export const TeamServiceCatalogSchema = z.array(TeamServiceCatalogItemSchema);

// Erro de compilação aqui = a documentação divergiu do DTO real.
type AssertDocMatchesDTO = ListTeamServiceCatalogResponseDTO extends z.infer<typeof TeamServiceCatalogSchema> ? true : never;
export const assertTeamServiceCatalogDocMatchesDTO: AssertDocMatchesDTO = true;

registry.registerPath({
  method: 'get',
  path: '/api/admin/team/services',
  tags: ['Equipe'],
  summary: 'Catálogo de serviços para a equipe (admin)',
  description:
    'Devolve os serviços ativos ordenados por nome (pt-BR), com duração, preço e comissão padrão, para montar o vínculo de um novo profissional. Exige a permissão team.write.',
  security: [{ [bearerAuth.name]: [] }],
  responses: {
    200: { description: 'Serviços ativos', content: jsonContent(TeamServiceCatalogSchema) },
    401: { description: 'Token ausente, inválido ou expirado', content: errorContent },
    403: { description: 'Sem permissão', content: errorContent },
  },
});
