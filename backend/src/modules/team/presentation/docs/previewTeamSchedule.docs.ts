import { TimeRangeSchema } from '@/modules/settings/presentation/docs/businessSettings.docs';
import { TimeOffConflictSchema } from '@/modules/team/presentation/docs/previewTimeOff.docs';
import { previewTeamScheduleBodySchema, previewTeamScheduleParamsSchema } from '@/modules/team/presentation/validators/previewTeamSchedule.schema';

import { bearerAuth, errorContent, jsonContent, registry } from '@/shared/openapi/registry';
import { z } from '@/shared/openapi/zod';

import type { PreviewTeamScheduleResponseDTO } from '@/modules/team/application/dtos/PreviewTeamScheduleDTO';

export const PreviewTeamScheduleResponseSchema = registry.register(
  'PreviewTeamScheduleResponse',
  z.object({
    days: z.array(
      z.object({
        weekday: z.number().int().min(0).max(6).openapi({ example: 1, description: '0 = domingo ... 6 = sábado' }),
        ranges: z.array(TimeRangeSchema),
        breaks: z.array(TimeRangeSchema),
      }),
    ),
    impactedAppointments: z.array(TimeOffConflictSchema),
  }),
);

// Erro de compilação aqui = a documentação divergiu do DTO real.
type AssertDocMatchesDTO = PreviewTeamScheduleResponseDTO extends z.infer<typeof PreviewTeamScheduleResponseSchema> ? true : never;
export const assertPreviewTeamScheduleDocMatchesDTO: AssertDocMatchesDTO = true;

registry.registerPath({
  method: 'post',
  path: '/api/admin/team/{id}/schedule/preview',
  tags: ['Equipe'],
  summary: 'Prévia da escala do profissional (admin)',
  description:
    'Não grava nada. Valida a escala semanal (os sete dias, até seis faixas de trabalho e de pausa por dia, sem sobreposição, pausas dentro de uma faixa de trabalho e faixas dentro do horário de funcionamento da unidade), normaliza a ordem e lista os agendamentos futuros ativos do profissional que ficariam fora das faixas ou sobre uma pausa. Exige a permissão team.write.',
  security: [{ [bearerAuth.name]: [] }],
  request: { params: previewTeamScheduleParamsSchema, body: { content: jsonContent(previewTeamScheduleBodySchema) } },
  responses: {
    200: { description: 'Escala normalizada e agendamentos impactados', content: jsonContent(PreviewTeamScheduleResponseSchema) },
    401: { description: 'Token ausente, inválido ou expirado', content: errorContent },
    403: { description: 'Sem permissão', content: errorContent },
    404: { description: 'Profissional ou unidade não encontrado', content: errorContent },
    422: { description: 'Dados inválidos ou escala fora do horário de funcionamento', content: errorContent },
  },
});
