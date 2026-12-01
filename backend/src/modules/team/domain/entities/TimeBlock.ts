import { randomUUID } from 'node:crypto';

export const TIME_BLOCK_TYPES = ['block', 'timeoff'] as const;
export type TimeBlockType = (typeof TIME_BLOCK_TYPES)[number];

export const TIME_OFF_REASONS = ['Folga', 'Férias', 'Atestado', 'Curso'] as const;
export type TimeOffReason = (typeof TIME_OFF_REASONS)[number];

export interface TimeBlockProps {
  id: string;
  barberId: string;
  start: Date;
  end: Date;
  type: TimeBlockType;
  reason: string;
}

export class TimeBlock {
  private constructor(private readonly props: TimeBlockProps) {}

  static create(input: Omit<TimeBlockProps, 'id'>): TimeBlock {
    return new TimeBlock({ id: randomUUID(), ...input });
  }

  get id(): string { return this.props.id; }
  get barberId(): string { return this.props.barberId; }
  get start(): Date { return this.props.start; }
  get end(): Date { return this.props.end; }
  get type(): TimeBlockType { return this.props.type; }
  get reason(): string { return this.props.reason; }
}
