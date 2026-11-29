import type { ListTimeOffBarbersResponseDTO } from '@/modules/team/application/dtos/ListTimeOffBarbersDTO';

import { bearerAuth, errorContent, jsonContent, registry } from '@/shared/openapi/registry';
import { z } from '@/shared/openapi/zod';

const TimeOffBarberSchema = registry.register(
  'TimeOffBarber',
  z.object({
    id: z.string().uuid().openapi({ example: '3f6c2a1e-8b7d-4c9a-9e2f-1a2b3c4d5e6f' }),
    name: z.string().openapi({ example: 'Rafael Nogueira' }),
    photo: z.string().nullable(),
    specialties: z.array(z.string()).openapi({ example: ['Degradê', 'Barba'] }),
    active: z.boolean(),
  }),
);

export const TimeOffBarberListSchema = z.array(TimeOffBarberSchema);

// Erro de compilação aqui = a documentação divergiu do DTO real.
type AssertDocMatchesDTO = ListTimeOffBarbersResponseDTO extends z.infer<typeof TimeOffBarberListSchema> ? true : never;
export const assertTimeOffBarberListDocMatchesDTO: AssertDocMatchesDTO = true;

registry.registerPath({
  method: 'get',
  path: '/api/admin/team/timeoff/barbers',
  tags: ['Equipe'],
  summary: 'Listar profissionais para folgas (admin)',
  description: 'Devolve todos os profissionais, ativos e inativos, ordenados por nome (pt-BR). Exige a permissão team.write.',
  security: [{ [bearerAuth.name]: [] }],
  responses: {
    200: { description: 'Profissionais', content: jsonContent(TimeOffBarberListSchema) },
    401: { description: 'Token ausente, inválido ou expirado', content: errorContent },
    403: { description: 'Sem permissão', content: errorContent },
  },
});
