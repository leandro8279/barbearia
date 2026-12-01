import { findCategoryName } from '@/modules/finance/domain/services/expenseCategories';
import { parseBoundary } from '@/modules/finance/domain/services/financeCalendar';

import { z } from '@/shared/openapi/zod';

const DESCRIPTION_MESSAGE = 'A descrição deve ter entre 2 e 120 caracteres.';
const AMOUNT_MESSAGE = 'O valor da despesa deve ser maior que zero.';

export const createExpenseBodySchema = z.object({
  description: z.string().trim().min(2, DESCRIPTION_MESSAGE).max(120, DESCRIPTION_MESSAGE).openapi({ example: 'Aluguel da unidade' }),
  category: z
    .string()
    .refine((value) => findCategoryName(value) !== undefined, 'Selecione uma categoria válida.')
    .openapi({ example: 'aluguel', description: 'Slug ou nome da categoria' }),
  amountCents: z
    .number({ error: AMOUNT_MESSAGE })
    .int(AMOUNT_MESSAGE)
    .positive(AMOUNT_MESSAGE)
    .openapi({ example: 320000, description: 'Em centavos' }),
  dueAt: z
    .string()
    .refine((value) => parseBoundary(value, false) !== null, 'Informe uma data de vencimento válida.')
    .openapi({ example: '2026-12-10', description: 'AAAA-MM-DD (início do dia em America/Sao_Paulo) ou data-hora ISO' }),
  recurring: z.boolean().default(false).openapi({ example: false }),
});

export type CreateExpenseBody = z.infer<typeof createExpenseBodySchema>;
