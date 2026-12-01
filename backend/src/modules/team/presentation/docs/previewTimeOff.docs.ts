import { APPOINTMENT_STATUSES } from '@/modules/appointments/domain/entities/Appointment';
import { previewTimeOffBodySchema } from '@/modules/team/presentation/validators/previewTimeOff.schema';

import { bearerAuth, errorContent, jsonContent, registry } from '@/shared/openapi/registry';
import { z } from '@/shared/openapi/zod';

import type { PreviewTimeOffResponseDTO } from '@/modules/team/application/dtos/PreviewTimeOffDTO';
export const TimeOffConflictSchema = z.object({
  id: z.string().uuid(),
  start: z.string().datetime(),
  end: z.string().datetime(),
  status: z.enum(APPOINTMENT_STATUSES).openapi({ example: 'confirmed' }),
  customerName: z.string().openapi({ example: 'João Silva' }),
  barberId: z.string().uuid(),
  barberName: z.string().openapi({ example: 'Rafael Nogueira' }),
});

export const PreviewTimeOffResponseSchema = registry.register(
  'PreviewTimeOffResponse',
  z.object({
    conflicts: z.array(TimeOffConflictSchema),
    count: z.number().int().openapi({ example: 10, description: 'Bloqueios que seriam criados (dias × profissionais)' }),
  }),
);

// Erro de compilação aqui = a documentação divergiu do DTO real.
type AssertDocMatchesDTO = PreviewTimeOffResponseDTO extends z.infer<typeof PreviewTimeOffResponseSchema> ? true : never;
export const assertPreviewTimeOffDocMatchesDTO: AssertDocMatchesDTO = true;

registry.registerPath({
  method: 'post',
  path: '/api/admin/team/timeoff/preview',
  tags: ['Equipe'],
  summary: 'Prévia de folga da equipe (admin)',
  description:
    'Não grava nada. Para cada dia entre `fromDate` e `toDate` (até 366 dias, fuso America/Sao_Paulo; sem `toDate`, só `fromDate`) e para cada profissional, calcula o bloqueio e lista os agendamentos ativos que ele atingiria, por ordem de início. `allDay` ignora os horários. `reason` é validado, mas não afeta o resultado. Exige a permissão team.write.',
  security: [{ [bearerAuth.name]: [] }],
  request: { body: { content: jsonContent(previewTimeOffBodySchema) } },
  responses: {
    200: { description: 'Conflitos e quantidade de bloqueios', content: jsonContent(PreviewTimeOffResponseSchema) },
    401: { description: 'Token ausente, inválido ou expirado', content: errorContent },
    403: { description: 'Sem permissão', content: errorContent },
    422: { description: 'Dados inválidos ou profissional inexistente', content: errorContent },
  },
});
