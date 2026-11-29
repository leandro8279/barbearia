import { daysBetween } from '@/modules/team/domain/services/timeOffIntervals';

import { z } from '@/shared/openapi/zod';

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;
const PERIOD_MESSAGE = 'Informe um período válido.';
const BARBERS_MESSAGE = 'Selecione profissionais válidos.';

export const TIME_OFF_REASONS = ['Folga', 'Férias', 'Atestado', 'Curso'] as const;

function isRealDate(value: string): boolean {
  if (!DATE_REGEX.test(value)) return false;

  const parsed = new Date(`${value}T12:00:00.000Z`);

  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export const previewTimeOffBodySchema = z
  .object({
    fromDate: z.string({ error: PERIOD_MESSAGE }).refine(isRealDate, PERIOD_MESSAGE).openapi({ example: '2026-12-01' }),
    toDate: z
      .string()
      .refine(isRealDate, PERIOD_MESSAGE)
      .optional()
      .openapi({ example: '2026-12-05', description: 'Padrão: fromDate. Máximo de um ano.' }),
    allDay: z.boolean().default(false).openapi({ example: true }),
    startTime: z.string().optional().openapi({ example: '09:00', description: 'Obrigatório se allDay = false.' }),
    endTime: z.string().optional().openapi({ example: '12:00', description: 'Obrigatório se allDay = false; maior que startTime.' }),
    barberIds: z
      .array(z.string().uuid(BARBERS_MESSAGE), { error: BARBERS_MESSAGE })
      .min(1, BARBERS_MESSAGE)
      .openapi({ example: ['3f6c2a1e-8b7d-4c9a-9e2f-1a2b3c4d5e6f'] }),
    reason: z.enum(TIME_OFF_REASONS, { error: 'Selecione um motivo válido.' }).openapi({ example: 'Folga' }),
  })
  .superRefine((value, ctx) => {
    const toDate = value.toDate ?? value.fromDate;

    if (toDate < value.fromDate) ctx.addIssue({ code: 'custom', message: PERIOD_MESSAGE, path: ['toDate'] });
    else if (daysBetween(value.fromDate, toDate) > 366)
      ctx.addIssue({ code: 'custom', message: 'O período não pode passar de um ano.', path: ['toDate'] });

    const { startTime = '', endTime = '' } = value;
    if (!value.allDay && !(TIME_REGEX.test(startTime) && TIME_REGEX.test(endTime) && startTime < endTime)) {
      ctx.addIssue({ code: 'custom', message: 'Informe um intervalo de horários válido.', path: ['endTime'] });
    }
  });

export type PreviewTimeOffBody = z.infer<typeof previewTimeOffBodySchema>;
