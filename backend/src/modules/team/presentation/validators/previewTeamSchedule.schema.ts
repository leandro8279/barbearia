import { timeToMinutes } from '@/modules/settings/domain/services/businessSchedule';

import { z } from '@/shared/openapi/zod';

const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;
const RANGE_MESSAGE = 'Confira os horários da escala.';

const intervals = (label: string) =>
  z
    .array(
      z
        .object({
          start: z.string().regex(TIME_REGEX, RANGE_MESSAGE).openapi({ example: '09:00' }),
          end: z.string().regex(TIME_REGEX, RANGE_MESSAGE).openapi({ example: '18:00' }),
        })
        .refine((range) => timeToMinutes(range.start) < timeToMinutes(range.end), { message: RANGE_MESSAGE, path: ['end'] }),
    )
    .max(6, `Cada dia pode ter até seis faixas de ${label}.`)
    .superRefine((items, ctx) => {
      const sorted = items.map(({ start, end }) => ({ start: timeToMinutes(start), end: timeToMinutes(end) })).sort((a, b) => a.start - b.start);

      if (sorted.some((range, index) => index > 0 && range.start < sorted[index - 1].end)) {
        ctx.addIssue({ code: 'custom', message: `As faixas de ${label} não podem se sobrepor.` });
      }
    })
    .default([]);

const daySchema = z
  .object({
    weekday: z
      .number()
      .int('Confira os dias da semana.')
      .min(0, 'Confira os dias da semana.')
      .max(6, 'Confira os dias da semana.')
      .openapi({ example: 1, description: '0 = domingo ... 6 = sábado' }),
    ranges: intervals('trabalho'),
    breaks: intervals('pausa'),
  })
  .superRefine((day, ctx) => {
    const inside = (pause: { start: string; end: string }) =>
      day.ranges.some((range) => timeToMinutes(pause.start) >= timeToMinutes(range.start) && timeToMinutes(pause.end) <= timeToMinutes(range.end));

    if (!day.breaks.every(inside)) {
      ctx.addIssue({ code: 'custom', message: 'Cada pausa precisa ficar dentro de uma faixa de trabalho.', path: ['breaks'] });
    }
  });

export const previewTeamScheduleParamsSchema = z.object({
  id: z.string().uuid('Id inválido').openapi({ example: '3f6c2a1e-8b7d-4c9a-9e2f-1a2b3c4d5e6f' }),
});

export const previewTeamScheduleBodySchema = z.object({
  days: z
    .array(daySchema)
    .length(7, 'Informe uma escala para cada um dos sete dias.')
    .superRefine((days, ctx) => {
      if (new Set(days.map((day) => day.weekday)).size !== days.length) ctx.addIssue({ code: 'custom', message: 'Confira os dias da semana.' });
    }),
});

export type PreviewTeamScheduleBody = z.infer<typeof previewTeamScheduleBodySchema>;
