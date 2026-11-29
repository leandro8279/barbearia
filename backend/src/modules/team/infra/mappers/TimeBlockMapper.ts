import { TimeBlock } from '@/modules/team/domain/entities/TimeBlock';
import { TimeBlockEntity } from '@/modules/team/infra/entities/TimeBlockEntity';

export class TimeBlockMapper {
  // shortcut: sem toDomain, nada lê bloqueios ainda; adicione quando houver rota de listagem.
  static toPersistence(block: TimeBlock): Omit<TimeBlockEntity, 'createdAt'> {
    return { id: block.id, barberId: block.barberId, start: block.start, end: block.end, type: block.type, reason: block.reason };
  }
}
