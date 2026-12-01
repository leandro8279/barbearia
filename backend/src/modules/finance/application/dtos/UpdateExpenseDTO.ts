import type { ITokenPayload } from '@/shared/interfaces/HttpInterface';

export interface UpdateExpenseDTO {
  id: string;
  description: string;
  category: string;
  amountCents: number;
  dueAt: Date;
  recurring: boolean;
  viewer: ITokenPayload;
}
