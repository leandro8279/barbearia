import { timeToMinutes } from '@/modules/settings/domain/services/businessSchedule';
import { byStart, isWithin } from '@/modules/team/domain/services/teamSchedule';

import { z } from '@/shared/openapi/zod';

const DAYS_MESSAGE = 'Informe uma escala para cada um dos sete dias.';
const WEEKDAY_MESSAGE = 'Dia da semana inválido.';

export const saveTeamScheduleParamsSchema = z.object({
  id: z.string().uuid('Id inválido').openapi({ example: '3f6c2a1e-8b7d-4c9a-9e2f-1a2b3c4d5e6f' }),
});

const intervals = (label: string) =>
  z
    .array(
      z
        .object({ start: z.string().openapi({ example: '09:00' }), end: z.string().openapi({ example: '18:00' }) })
        .refine((range) => timeToMinutes(range.start) < timeToMinutes(range.end), { message: `Confira os horários de ${label}.`, path: ['end'] }),
    )
    .max(6, `Confira as faixas de ${label}.`)
    .superRefine((ranges, ctx) => {
      const sorted = [...ranges].sort(byStart);

      if (sorted.some((range, index) => index > 0 && timeToMinutes(range.start) < timeToMinutes(sorted[index - 1].end))) {
        ctx.addIssue({ code: 'custom', message: `As faixas de ${label} não podem se sobrepor.` });
      }
    });

const dayScheduleSchema = z
  .object({
    weekday: z
      .number()
      .int(WEEKDAY_MESSAGE)
      .min(0, WEEKDAY_MESSAGE)
      .max(6, WEEKDAY_MESSAGE)
      .openapi({ example: 1, description: '0 = domingo ... 6 = sábado' }),
    ranges: intervals('trabalho').default([]),
    breaks: intervals('pausas').default([]),
  })
  .superRefine(({ ranges, breaks }, ctx) => {
    if (!breaks.every((pause) => ranges.some((range) => isWithin(pause, range)))) {
      ctx.addIssue({ code: 'custom', message: 'Cada pausa precisa ficar dentro de uma faixa de trabalho.', path: ['breaks'] });
    }
  });

export const saveTeamScheduleBodySchema = z.object({
  days: z
    .array(dayScheduleSchema)
    .length(7, DAYS_MESSAGE)
    .superRefine((days, ctx) => {
      if (new Set(days.map((day) => day.weekday)).size !== days.length) ctx.addIssue({ code: 'custom', message: DAYS_MESSAGE });
    }),
  confirmAffected: z
    .boolean()
    .default(false)
    .openapi({ example: false, description: 'Confirma a gravação mesmo que agendamentos futuros fiquem fora da nova escala.' }),
});

export type SaveTeamScheduleBody = z.infer<typeof saveTeamScheduleBodySchema>;
