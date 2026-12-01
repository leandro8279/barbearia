export const EXPENSE_CATEGORIES = [
  { slug: 'aluguel', name: 'Aluguel' },
  { slug: 'energia', name: 'Energia' },
  { slug: 'produtos', name: 'Produtos' },
  { slug: 'comissoes', name: 'Comissões' },
  { slug: 'marketing', name: 'Marketing' },
] as const;

const LEGACY_CATEGORY_ALIASES: ReadonlyMap<string, string> = new Map([
  ['Estrutura', 'Aluguel'],
  ['Insumos', 'Produtos'],
  ['Utilidades', 'Energia'],
]);

export const normalizeCategoryName = (value: string): string => LEGACY_CATEGORY_ALIASES.get(value) ?? value;

export const findCategoryName = (value: string): string | undefined =>
  EXPENSE_CATEGORIES.find((category) => category.slug === value || category.name === value)?.name;

export function resolveCategoryFilter(value: string): string[] {
  const canonical = findCategoryName(value) ?? normalizeCategoryName(value);
  const aliases = [...LEGACY_CATEGORY_ALIASES].filter(([, target]) => target === canonical).map(([legacy]) => legacy);

  return [canonical, ...aliases];
}
