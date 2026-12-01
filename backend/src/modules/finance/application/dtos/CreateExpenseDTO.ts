export interface CreateExpenseDTO {
  description: string;
  category: string;
  amountCents: number;
  dueAt: Date;
  recurring: boolean;
  actorId: string;
}
