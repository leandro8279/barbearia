import type { GetTeamProfileResponseDTO } from '@/modules/team/application/dtos/GetTeamProfileDTO';
import { updateTeamMemberParamsSchema } from '@/modules/team/presentation/validators/updateTeamMember.schema';

import { bearerAuth, errorContent, jsonContent, registry } from '@/shared/openapi/registry';
import { z } from '@/shared/openapi/zod';

const TeamProfileServiceSchema = z.object({
  serviceId: z.string().uuid().openapi({ example: '3f6c2a1e-8b7d-4c9a-9e2f-1a2b3c4d5e6f' }),
  name: z.string().openapi({ example: 'Corte masculino' }),
  durationMin: z.number().int().nullable().openapi({ example: null, description: 'Sempre null: o vínculo não guarda duração específica' }),
  defaultDurationMin: z.number().int().openapi({ example: 40 }),
  price: z.number().int().nullable().openapi({ example: null, description: 'Sempre null: o vínculo não guarda preço específico' }),
  defaultPrice: z.number().int().openapi({ example: 5000, description: 'Em centavos' }),
  commissionPct: z.number().nullable().openapi({ example: 50, description: 'Comissão do vínculo; null quando não há vínculo explícito' }),
  defaultCommissionPct: z.number().openapi({ example: 45 }),
  assigned: z
    .boolean()
    .openapi({ example: true, description: 'true se o profissional tem vínculo com o serviço ou não tem nenhum vínculo (atende todos)' }),
});

export const TeamProfileSchema = registry.register(
  'TeamProfile',
  z.object({
    barber: z.object({
      id: z.string().uuid(),
      slug: z.string().openapi({ example: 'rafael' }),
      bio: z.string(),
      specialties: z.array(z.string()).openapi({ example: ['Degradê', 'Barba'] }),
      photo: z.string().nullable().openapi({ description: 'Foto do profissional; sem ela, o avatar do usuário' }),
      pixKey: z.string().openapi({ example: 'rafael@barbearia.local', description: 'Vazio quando não cadastrada' }),
      commissionServicePct: z.number().openapi({ example: 45 }),
      commissionProductPct: z.number().openapi({ example: 10 }),
      active: z.boolean(),
    }),
    user: z.object({
      id: z.string().uuid(),
      name: z.string().openapi({ example: 'Rafael Nogueira' }),
      email: z.string().openapi({ example: 'rafael@barbearia.local' }),
      phone: z.string().openapi({ example: '62999990001' }),
      cpf: z.string().openapi({ description: 'Vazio quando não cadastrado' }),
      role: z.string().openapi({ example: 'barber' }),
      active: z.boolean(),
      hasPassword: z.boolean().openapi({ description: 'false enquanto o convite não foi aceito' }),
    }),
    services: z.array(TeamProfileServiceSchema).openapi({ description: 'Serviços ativos, ordenados por nome (pt-BR)' }),
  }),
);

// Erro de compilação aqui = a documentação divergiu do DTO real.
type AssertDocMatchesDTO = GetTeamProfileResponseDTO extends z.infer<typeof TeamProfileSchema> ? true : never;
export const assertTeamProfileDocMatchesDTO: AssertDocMatchesDTO = true;

registry.registerPath({
  method: 'get',
  path: '/api/admin/team/{id}',
  tags: ['Equipe'],
  summary: 'Perfil do profissional (admin)',
  description:
    'Devolve o perfil do profissional, o usuário vinculado e todos os serviços ativos com a atribuição dele (sem vínculos, atende todos). Exige a permissão team.write.',
  security: [{ [bearerAuth.name]: [] }],
  request: { params: updateTeamMemberParamsSchema },
  responses: {
    200: { description: 'Perfil do profissional', content: jsonContent(TeamProfileSchema) },
    401: { description: 'Token ausente, inválido ou expirado', content: errorContent },
    403: { description: 'Sem permissão', content: errorContent },
    404: { description: 'Profissional ou usuário vinculado não encontrado', content: errorContent },
    422: { description: 'Id inválido', content: errorContent },
  },
});
