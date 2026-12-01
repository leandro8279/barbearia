import { EXPENSE_CATEGORIES } from '@/modules/finance/domain/services/expenseCategories';
import { parseBoundary } from '@/modules/finance/domain/services/financeCalendar';

import { z } from '@/shared/openapi/zod';

const DESCRIPTION_MESSAGE = 'A descrição deve ter entre 2 e 120 caracteres.';
const CATEGORY_MESSAGE = 'Selecione uma categoria válida.';
const AMOUNT_MESSAGE = 'O valor da despesa deve ser maior que zero.';
const DUE_MESSAGE = 'Informe uma data de vencimento válida.';

const findCategory = (value: string) => EXPENSE_CATEGORIES.find((category) => category.slug === value || category.name === value);

export const updateExpenseParamsSchema = z.object({
  id: z.string().uuid('Id inválido').openapi({ example: '3f6c2a1e-8b7d-4c9a-9e2f-1a2b3c4d5e6f' }),
});

export const updateExpenseBodySchema = z.object({
  description: z.string().trim().min(2, DESCRIPTION_MESSAGE).max(120, DESCRIPTION_MESSAGE).openapi({ example: 'Aluguel da unidade' }),
  category: z
    .string()
    .refine((value) => findCategory(value), CATEGORY_MESSAGE)
    .transform((value) => findCategory(value)!.name)
    .openapi({ example: 'aluguel', description: 'Slug ou nome da categoria' }),
  amountCents: z
    .number({ error: AMOUNT_MESSAGE })
    .int(AMOUNT_MESSAGE)
    .positive(AMOUNT_MESSAGE)
    .openapi({ example: 320000, description: 'Em centavos' }),
  dueAt: z
    .string({ error: DUE_MESSAGE })
    .refine((value) => parseBoundary(value, false) !== null, DUE_MESSAGE)
    .transform((value) => parseBoundary(value, false)!)
    .openapi({ example: '2026-12-10', description: 'AAAA-MM-DD (fuso America/Sao_Paulo) ou data-hora ISO' }),
  recurring: z.boolean({ error: 'Informe se a despesa é recorrente.' }).default(false).openapi({ example: false }),
});

export type UpdateExpenseBody = z.infer<typeof updateExpenseBodySchema>;
