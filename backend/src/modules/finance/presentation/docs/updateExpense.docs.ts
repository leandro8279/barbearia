import type { ExpenseResponseDTO } from '@/modules/finance/application/dtos/ExpenseResponseDTO';
import { ExpenseSchema } from '@/modules/finance/presentation/docs/expenses.docs';
import { updateExpenseBodySchema, updateExpenseParamsSchema } from '@/modules/finance/presentation/validators/updateExpense.schema';

import { bearerAuth, errorContent, jsonContent, registry } from '@/shared/openapi/registry';
import { z } from '@/shared/openapi/zod';

// Erro de compilação aqui = a documentação divergiu do DTO real.
type AssertDocMatchesDTO = ExpenseResponseDTO extends z.infer<typeof ExpenseSchema> ? true : never;
export const assertUpdateExpenseDocMatchesDTO: AssertDocMatchesDTO = true;

registry.registerPath({
  method: 'patch',
  path: '/api/admin/finance/expenses/{id}',
  tags: ['Financeiro'],
  summary: 'Atualizar despesa (admin)',
  description:
    'Substitui descrição, categoria, valor, vencimento e recorrência (corpo completo; `recurring` ausente vira false). Status e pagamento não mudam aqui. Despesa já paga exige também finance.manage. Registra auditoria. Exige a permissão finance.write.',
  security: [{ [bearerAuth.name]: [] }],
  request: { params: updateExpenseParamsSchema, body: { content: jsonContent(updateExpenseBodySchema) } },
  responses: {
    200: { description: 'Despesa atualizada', content: jsonContent(ExpenseSchema) },
    401: { description: 'Token ausente, inválido ou expirado', content: errorContent },
    403: { description: 'Sem permissão (despesa paga exige finance.manage)', content: errorContent },
    404: { description: 'Despesa não encontrada', content: errorContent },
    422: { description: 'Dados inválidos', content: errorContent },
  },
});
