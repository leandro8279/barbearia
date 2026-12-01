import { APPOINTMENT_STATUSES } from '@/modules/appointments/domain/entities/Appointment';
import { TIME_BLOCK_TYPES } from '@/modules/team/domain/entities/TimeBlock';
import { createTimeOffBodySchema } from '@/modules/team/presentation/validators/createTimeOff.schema';

import { bearerAuth, errorContent, jsonContent, registry } from '@/shared/openapi/registry';
import { z } from '@/shared/openapi/zod';

import type { CreateTimeOffResponseDTO } from '@/modules/team/application/dtos/CreateTimeOffDTO';
const TimeBlockSchema = z.object({
  id: z.string().uuid(),
  barberId: z.string().uuid(),
  start: z.string().datetime(),
  end: z.string().datetime(),
  type: z.enum(TIME_BLOCK_TYPES).openapi({ example: 'timeoff' }),
  reason: z.string().openapi({ example: 'Férias' }),
});

const TimeOffConflictSchema = z.object({
  id: z.string().uuid(),
  start: z.string().datetime(),
  end: z.string().datetime(),
  status: z.enum(APPOINTMENT_STATUSES).openapi({ example: 'confirmed' }),
  customerName: z.string().openapi({ example: 'João Silva' }),
  barberId: z.string().uuid(),
  barberName: z.string().openapi({ example: 'Rafael Nogueira' }),
});

export const CreateTimeOffResponseSchema = registry.register(
  'CreateTimeOffResponse',
  z.object({
    items: z.array(TimeBlockSchema),
    conflicts: z.array(TimeOffConflictSchema).openapi({ description: 'Sempre vazio em 201; em conflito a resposta é 409.' }),
  }),
);

// Erro de compilação aqui = a documentação divergiu do DTO real.
type AssertDocMatchesDTO = CreateTimeOffResponseDTO extends z.infer<typeof CreateTimeOffResponseSchema> ? true : never;
export const assertCreateTimeOffDocMatchesDTO: AssertDocMatchesDTO = true;

registry.registerPath({
  method: 'post',
  path: '/api/admin/team/timeoff',
  tags: ['Equipe'],
  summary: 'Registrar folga da equipe (admin)',
  description:
    'Cria um bloqueio de tipo `timeoff` por dia do período (até 366 dias) e por profissional, no fuso America/Sao_Paulo. Com `allDay`, cada bloqueio vai da meia-noite à meia-noite seguinte; senão exige `startTime` < `endTime`. Se houver atendimentos ativos no período, responde 409 com `details.conflicts` e nada é gravado. A gravação é atômica e registra auditoria. Exige a permissão team.write.',
  security: [{ [bearerAuth.name]: [] }],
  request: { body: { content: jsonContent(createTimeOffBodySchema) } },
  responses: {
    201: { description: 'Folga registrada', content: jsonContent(CreateTimeOffResponseSchema) },
    401: { description: 'Token ausente, inválido ou expirado', content: errorContent },
    403: { description: 'Sem permissão', content: errorContent },
    409: { description: 'Há atendimentos no período (`details.conflicts`)', content: errorContent },
    422: { description: 'Dados inválidos ou profissional inexistente', content: errorContent },
  },
});
