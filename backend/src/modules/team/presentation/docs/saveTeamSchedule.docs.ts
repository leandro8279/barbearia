import { TimeRangeSchema } from '@/modules/settings/presentation/docs/businessSettings.docs';
import { TimeOffConflictSchema } from '@/modules/team/presentation/docs/previewTimeOff.docs';
import { saveTeamScheduleBodySchema, saveTeamScheduleParamsSchema } from '@/modules/team/presentation/validators/saveTeamSchedule.schema';

import { bearerAuth, errorContent, jsonContent, registry } from '@/shared/openapi/registry';
import { z } from '@/shared/openapi/zod';

import type { SaveTeamScheduleResponseDTO } from '@/modules/team/application/dtos/SaveTeamScheduleDTO';
export const SaveTeamScheduleResponseSchema = registry.register(
  'SaveTeamScheduleResponse',
  z.object({
    days: z.array(
      z.object({
        barberId: z.string().uuid(),
        weekday: z.number().int().min(0).max(6).openapi({ example: 1, description: '0 = domingo ... 6 = sábado' }),
        ranges: z.array(TimeRangeSchema),
        breaks: z.array(TimeRangeSchema),
      }),
    ),
    impactedAppointments: z.array(TimeOffConflictSchema),
  }),
);

// Erro de compilação aqui = a documentação divergiu do DTO real.
type AssertDocMatchesDTO = SaveTeamScheduleResponseDTO extends z.infer<typeof SaveTeamScheduleResponseSchema> ? true : never;
export const assertSaveTeamScheduleDocMatchesDTO: AssertDocMatchesDTO = true;

registry.registerPath({
  method: 'patch',
  path: '/api/admin/team/{id}/schedule',
  tags: ['Equipe'],
  summary: 'Salvar escala do profissional (admin)',
  description:
    'Substitui a escala semanal do profissional (os sete dias, até seis faixas de trabalho e seis pausas por dia, sem sobreposição). As faixas precisam caber no horário de funcionamento da unidade e cada pausa, dentro de uma faixa. Se agendamentos futuros ativos ficarem fora da escala, responde 409 com a lista, a menos que `confirmAffected` seja true. Registra auditoria. Exige a permissão team.write.',
  security: [{ [bearerAuth.name]: [] }],
  request: { params: saveTeamScheduleParamsSchema, body: { content: jsonContent(saveTeamScheduleBodySchema) } },
  responses: {
    200: { description: 'Escala salva', content: jsonContent(SaveTeamScheduleResponseSchema) },
    401: { description: 'Token ausente, inválido ou expirado', content: errorContent },
    403: { description: 'Sem permissão', content: errorContent },
    404: { description: 'Profissional ou unidade não encontrados', content: errorContent },
    409: { description: 'A escala afeta agendamentos futuros (`details.impactedAppointments`)', content: errorContent },
    422: { description: 'Dados inválidos ou escala fora do horário de funcionamento', content: errorContent },
  },
});
