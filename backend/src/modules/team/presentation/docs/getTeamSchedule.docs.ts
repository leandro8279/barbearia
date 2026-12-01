import type { GetTeamScheduleResponseDTO } from '@/modules/team/application/dtos/GetTeamScheduleDTO';
import { getTeamScheduleParamsSchema } from '@/modules/team/presentation/validators/getTeamSchedule.schema';

import { bearerAuth, errorContent, jsonContent, registry } from '@/shared/openapi/registry';
import { z } from '@/shared/openapi/zod';

const TimeRangeSchema = z.object({
  start: z.string().openapi({ example: '09:00' }),
  end: z.string().openapi({ example: '18:00' }),
});

export const TeamScheduleSchema = registry.register(
  'TeamSchedule',
  z.object({
    barber: z.object({ id: z.string().uuid(), name: z.string().openapi({ example: 'Rafael Nogueira' }) }),
    days: z.array(
      z.object({
        weekday: z.number().int().min(0).max(6).openapi({ example: 1, description: '0 = domingo ... 6 = sábado' }),
        ranges: z.array(TimeRangeSchema).openapi({ description: 'Faixas de trabalho do profissional' }),
        breaks: z.array(TimeRangeSchema).openapi({ description: 'Pausas do profissional' }),
        businessHours: z.array(TimeRangeSchema).openapi({ description: 'Expediente da unidade principal no dia' }),
      }),
    ),
  }),
);

// Erro de compilação aqui = a documentação divergiu do DTO real.
type AssertDocMatchesDTO = GetTeamScheduleResponseDTO extends z.infer<typeof TeamScheduleSchema> ? true : never;
export const assertTeamScheduleDocMatchesDTO: AssertDocMatchesDTO = true;

registry.registerPath({
  method: 'get',
  path: '/api/admin/team/{id}/schedule',
  tags: ['Equipe'],
  summary: 'Escala semanal do profissional (admin)',
  description:
    'Devolve os sete dias da semana (0 = domingo) com faixas de trabalho, pausas e o expediente da unidade principal. Dia sem escala volta com listas vazias. Funciona para profissional inativo. Exige a permissão team.write.',
  security: [{ [bearerAuth.name]: [] }],
  request: { params: getTeamScheduleParamsSchema },
  responses: {
    200: { description: 'Escala semanal', content: jsonContent(TeamScheduleSchema) },
    401: { description: 'Token ausente, inválido ou expirado', content: errorContent },
    403: { description: 'Sem permissão', content: errorContent },
    404: { description: 'Profissional não encontrado', content: errorContent },
    422: { description: 'Id inválido', content: errorContent },
  },
});
