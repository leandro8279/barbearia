import { TIME_OFF_REASONS } from '@/modules/team/domain/entities/TimeBlock';
import { daysBetween } from '@/modules/team/domain/services/timeOffSchedule';

import { z } from '@/shared/openapi/zod';

const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;
const PERIOD_MESSAGE = 'Informe um período válido.';
const TIME_MESSAGE = 'Informe um intervalo de horários válido.';

function isRealDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const parsed = new Date(`${value}T12:00:00.000Z`);

  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

const date = () => z.string({ error: PERIOD_MESSAGE }).refine(isRealDate, PERIOD_MESSAGE);

export const createTimeOffBodySchema = z
  .object({
    fromDate: date().openapi({ example: '2026-12-20' }),
    toDate: date().optional().openapi({ example: '2026-12-27', description: 'Padrão: fromDate.' }),
    allDay: z.boolean().default(false).openapi({ example: true }),
    startTime: z.string().regex(TIME_REGEX, TIME_MESSAGE).optional().openapi({ example: '09:00', description: 'Obrigatório se allDay = false.' }),
    endTime: z.string().regex(TIME_REGEX, TIME_MESSAGE).optional().openapi({ example: '12:00', description: 'Obrigatório se allDay = false.' }),
    barberIds: z
      .array(z.string().uuid('Id de profissional inválido'))
      .min(1, 'Selecione profissionais válidos.')
      .openapi({ example: ['3f6c2a1e-8b7d-4c9a-9e2f-1a2b3c4d5e6f'] }),
    reason: z.enum(TIME_OFF_REASONS, { error: 'Selecione um motivo válido.' }).openapi({ example: 'Férias' }),
  })
  .superRefine(({ fromDate, toDate = fromDate, allDay, startTime, endTime }, ctx) => {
    const days = daysBetween(fromDate, toDate);

    if (days < 1) ctx.addIssue({ code: 'custom', message: PERIOD_MESSAGE, path: ['toDate'] });
    else if (days > 366) ctx.addIssue({ code: 'custom', message: 'O período não pode passar de um ano.', path: ['toDate'] });

    if (!allDay && (!startTime || !endTime || startTime >= endTime)) {
      ctx.addIssue({ code: 'custom', message: TIME_MESSAGE, path: ['endTime'] });
    }
  });

export type CreateTimeOffBody = z.infer<typeof createTimeOffBodySchema>;
