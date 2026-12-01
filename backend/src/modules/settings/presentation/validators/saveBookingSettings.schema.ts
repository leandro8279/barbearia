import { z } from '@/shared/openapi/zod';

const int = (message: string, min: number, max: number) => z.number({ error: message }).int(message).min(min, message).max(max, message);

export const saveBookingSettingsBodySchema = z.object({
  slotGranularityMin: z
    .union([z.literal(15), z.literal(30)], { error: 'A grade deve ser de 15 ou 30 minutos.' })
    .openapi({ example: 15, description: '15 ou 30' }),
  minAdvanceMin: int('A antecedência mínima deve estar entre 0 e 10080.', 0, 10080).openapi({ example: 60 }),
  maxDays: int('O limite de dias deve estar entre 1 e 365.', 1, 365).openapi({ example: 45 }),
  defaultBufferMin: int('O intervalo entre atendimentos deve estar entre 0 e 120.', 0, 120).openapi({ example: 0 }),
  cancelBeforeHours: int('A janela de cancelamento deve estar entre 0 e 720.', 0, 720).openapi({ example: 4 }),
  rescheduleBeforeHours: int('A janela de reagendamento deve estar entre 0 e 720.', 0, 720).openapi({ example: 4 }),
  maxReschedules: int('O limite de reagendamentos deve estar entre 0 e 20.', 0, 20).openapi({ example: 2 }),
  autoConfirm: z.boolean().default(false).openapi({ example: true }),
  maxFutureAppointments: int('O limite de agendamentos futuros deve estar entre 1 e 50.', 1, 50).openapi({ example: 3 }),
});

export type SaveBookingSettingsBody = z.infer<typeof saveBookingSettingsBodySchema>;
