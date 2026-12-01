import { z } from '@/shared/openapi/zod';
import { isValidCnpj } from '@/shared/utils/cnpj';
import { isValidCpf, normalizeCpf } from '@/shared/utils/cpf';
import { isValidBrazilianPhone } from '@/shared/utils/phone';
import { slugify } from '@/shared/utils/slug';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PIX_RANDOM_KEY = /^(?:[a-f\d]{32}|[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12})$/i;
const DATA_IMAGE_REGEX = /^data:image\/(?:png|jpe?g|webp);base64,([A-Za-z0-9+/]*={0,2})$/;
const PHOTO_MESSAGE = 'Use uma foto PNG, JPG ou WebP (até 90 KB) ou uma URL válida.';
const PCT_MESSAGE = 'As comissões devem ficar entre 0% e 100%.';
const NAME_MESSAGE = 'Informe um nome entre 2 e 100 caracteres.';

export const MAX_TEAM_PHOTO_BYTES = 90 * 1024;

const isValidPixKey = (value: string) =>
  value === '' || EMAIL_REGEX.test(value) || isValidCpf(value) || isValidCnpj(value) || isValidBrazilianPhone(value) || PIX_RANDOM_KEY.test(value);

function isValidPhoto(value: string): boolean {
  if (value === '') return true;
  if (value.startsWith('data:')) {
    const match = DATA_IMAGE_REGEX.exec(value);
    return match !== null && Buffer.from(match[1], 'base64').byteLength <= MAX_TEAM_PHOTO_BYTES;
  }

  return value.length <= 500 && (/^\/[A-Za-z0-9/_./-]{1,200}$/.test(value) || /^https?:\/\/\S+$/i.test(value));
}

const pct = () => z.number(PCT_MESSAGE).min(0, PCT_MESSAGE).max(100, PCT_MESSAGE);

const serviceAssignmentSchema = z.object({
  serviceId: z.string().uuid('Id de serviço inválido').openapi({ example: '3f6c2a1e-8b7d-4c9a-9e2f-1a2b3c4d5e6f' }),
  assigned: z.boolean().openapi({ example: true }),
  commissionPct: pct().nullish().openapi({ example: 45, description: 'Ausente: usa a comissão do serviço.' }),
});

export const createTeamProfileBodySchema = z
  .object({
    name: z.string().trim().min(2, NAME_MESSAGE).max(100, NAME_MESSAGE).openapi({ example: 'Rafael Nogueira' }),
    email: z.string().trim().toLowerCase().max(160).regex(EMAIL_REGEX, 'Informe um e-mail válido.').openapi({ example: 'rafael@barbearia.com' }),
    phone: z.string().refine(isValidBrazilianPhone, 'Informe um telefone válido com DDD.').openapi({ example: '(62) 99999-0001' }),
    cpf: z
      .string()
      .refine((value) => normalizeCpf(value) === '' || isValidCpf(value), 'Informe um CPF válido ou deixe o campo vazio.')
      .default('')
      .openapi({ example: '529.982.247-25' }),
    pixKey: z
      .string()
      .trim()
      .max(120, 'Informe uma chave Pix válida.')
      .refine(isValidPixKey, 'Informe uma chave Pix válida.')
      .default('')
      .openapi({ example: 'rafael@barbearia.com' }),
    photo: z.string().trim().refine(isValidPhoto, PHOTO_MESSAGE).default('').openapi({ description: 'Data URL (até 90 KB), caminho ou URL.' }),
    bio: z.string().trim().max(600, 'A biografia deve ter até 600 caracteres.').default(''),
    specialties: z
      .array(z.string().trim().max(40, 'Informe até 12 especialidades com no máximo 40 caracteres cada.'))
      .max(12, 'Informe até 12 especialidades com no máximo 40 caracteres cada.')
      .default([])
      .openapi({ example: ['Degradê', 'Barba'] }),
    commissionServicePct: pct().openapi({ example: 45 }),
    commissionProductPct: pct().openapi({ example: 10 }),
    active: z.boolean().default(true),
    services: z.array(serviceAssignmentSchema, { error: 'Confira os serviços do profissional.' }),
  })
  .superRefine((value, ctx) => {
    if (!slugify(value.name)) ctx.addIssue({ code: 'custom', message: 'O nome precisa ter letras ou números.', path: ['name'] });

    const selected = value.services.filter(({ assigned }) => assigned);

    if (!selected.length) ctx.addIssue({ code: 'custom', message: 'Selecione ao menos um serviço para o profissional.', path: ['services'] });
    if (new Set(selected.map(({ serviceId }) => serviceId)).size !== selected.length) {
      ctx.addIssue({ code: 'custom', message: 'Há serviços duplicados na configuração.', path: ['services'] });
    }
  });

export type CreateTeamProfileBody = z.infer<typeof createTeamProfileBodySchema>;
