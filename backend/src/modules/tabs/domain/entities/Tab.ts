export const TAB_STATUSES = ['open', 'closed'] as const;
export type TabStatus = (typeof TAB_STATUSES)[number];

export const TAB_ITEM_KINDS = ['service', 'product'] as const;
export type TabItemKind = (typeof TAB_ITEM_KINDS)[number];
