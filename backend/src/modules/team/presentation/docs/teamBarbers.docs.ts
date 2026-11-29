import type { ListTeamBarbersResponseDTO } from '@/modules/team/application/dtos/ListTeamBarbersDTO';

import { bearerAuth, errorContent, jsonContent, registry } from '@/shared/openapi/registry';
import { z } from '@/shared/openapi/zod';

const TeamBarberSchema = registry.register(
  'TeamBarber',
  z.object({
    id: z.string().uuid(),
    name: z.string().openapi({ example: 'Rafael Nogueira' }),
    photo: z.string().nullable().openapi({ description: 'Foto do profissional; sem ela, o avatar do usuário' }),
    specialties: z.array(z.string()).openapi({ example: ['Degradê', 'Barba'] }),
    active: z.boolean(),
  }),
);

export const TeamBarberListSchema = z.array(TeamBarberSchema);

// Erro de compilação aqui = a documentação divergiu do DTO real.
type AssertDocMatchesDTO = ListTeamBarbersResponseDTO extends z.infer<typeof TeamBarberListSchema> ? true : never;
export const assertTeamBarberListDocMatchesDTO: AssertDocMatchesDTO = true;

registry.registerPath({
  method: 'get',
  path: '/api/admin/team',
  tags: ['Equipe'],
  summary: 'Listar profissionais da equipe (admin)',
  description:
    'Perfis de barbeiro (inclusive inativos), ordenados por nome. Usuário com papel barbeiro vê só o próprio perfil; os demais precisam da permissão team.read.',
  security: [{ [bearerAuth.name]: [] }],
  responses: {
    200: { description: 'Profissionais', content: jsonContent(TeamBarberListSchema) },
    401: { description: 'Token ausente, inválido ou expirado', content: errorContent },
    403: { description: 'Sem permissão', content: errorContent },
  },
});
