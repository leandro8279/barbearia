import { UserSchema } from '@/modules/auth/presentation/docs/user.schema';
import { createTeamProfileBodySchema } from '@/modules/team/presentation/validators/createTeamProfile.schema';

import { bearerAuth, errorContent, jsonContent, registry } from '@/shared/openapi/registry';
import { z } from '@/shared/openapi/zod';

import type { CreateTeamProfileResponseDTO } from '@/modules/team/application/dtos/CreateTeamProfileDTO';

export const CreateTeamProfileResponseSchema = registry.register(
  'CreateTeamProfileResponse',
  z.object({
    barber: z.object({
      id: z.string().uuid(),
      slug: z.string().openapi({ example: 'rafael-nogueira' }),
      bio: z.string(),
      specialties: z.array(z.string()).openapi({ example: ['Degradê', 'Barba'] }),
      photo: z.string().nullable(),
      pixKey: z.string().nullable(),
      commissionServicePct: z.number().openapi({ example: 45 }),
      commissionProductPct: z.number().openapi({ example: 10 }),
      active: z.boolean(),
    }),
    user: UserSchema.omit({ tokenVersion: true }),
    inviteToken: z
      .string()
      .nullable()
      .openapi({ example: null, description: 'Só vem preenchido quando o convite foi gerado e o e-mail não pôde ser enviado.' }),
    inviteSent: z.boolean().openapi({ example: true, description: 'false também quando o usuário já tinha senha e nenhum convite foi gerado.' }),
  }),
);

// Erro de compilação aqui = a documentação divergiu do DTO real.
type AssertDocMatchesDTO = CreateTeamProfileResponseDTO extends z.infer<typeof CreateTeamProfileResponseSchema> ? true : never;
export const assertCreateTeamProfileDocMatchesDTO: AssertDocMatchesDTO = true;

registry.registerPath({
  method: 'post',
  path: '/api/admin/team',
  tags: ['Equipe'],
  summary: 'Cadastrar profissional (admin)',
  description:
    'Cria o usuário (papel barbeiro, sem senha) e o perfil com os serviços marcados como assigned = true (ao menos um). Se o e-mail pertencer a um convidado barbeiro sem perfil, ele é reaproveitado. Quem não tem senha recebe link de definição (uso único, 48 h; usa POST /api/auth/reset); se o e-mail falhar, o token volta na resposta. Slug gerado do nome, com sufixo numérico em colisão. Comissão do vínculo ausente usa a do serviço. Registra auditoria. Exige a permissão team.write.',
  security: [{ [bearerAuth.name]: [] }],
  request: { body: { content: jsonContent(createTeamProfileBodySchema) } },
  responses: {
    201: { description: 'Profissional criado', content: jsonContent(CreateTeamProfileResponseSchema) },
    401: { description: 'Token ausente, inválido ou expirado', content: errorContent },
    403: { description: 'Sem permissão', content: errorContent },
    409: { description: 'E-mail, telefone, CPF ou chave Pix já cadastrados', content: errorContent },
    422: { description: 'Dados inválidos ou serviço indisponível', content: errorContent },
  },
});
