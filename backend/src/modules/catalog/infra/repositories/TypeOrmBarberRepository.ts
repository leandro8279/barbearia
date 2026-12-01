import { Barber } from '@/modules/catalog/domain/entities/Barber';
import { IBarberRepository } from '@/modules/catalog/domain/repositories/BarberRepositoryInterface';
import { BarberEntity } from '@/modules/catalog/infra/entities/BarberEntity';
import { BarberServiceEntity } from '@/modules/catalog/infra/entities/BarberServiceEntity';
import { BarberMapper } from '@/modules/catalog/infra/mappers/BarberMapper';
import { UserEntity } from '@/modules/users/infra/entities/UserEntity';

import { DataSource, FindOptionsWhere, In, Repository } from 'typeorm';

export class TypeOrmBarberRepository implements IBarberRepository {
  private readonly barbers: Repository<BarberEntity>;
  private readonly links: Repository<BarberServiceEntity>;
  private readonly users: Repository<UserEntity>;

  constructor(dataSource: DataSource) {
    this.barbers = dataSource.getRepository(BarberEntity);
    this.links = dataSource.getRepository(BarberServiceEntity);
    this.users = dataSource.getRepository(UserEntity);
  }

  async findActive(): Promise<Barber[]> {
    const barbers = await this.barbers.findBy({ active: true });
    if (!barbers.length) return [];

    const [users, links] = await Promise.all([
      this.users.find({ where: { id: In(barbers.map((b) => b.userId)) }, select: { id: true, name: true } }),
      this.links.findBy({ barberId: In(barbers.map((b) => b.id)) }),
    ]);

    const nameByUserId = new Map(users.map((u) => [u.id, u.name]));
    const linksByBarberId = Map.groupBy(links, (link) => link.barberId);

    return barbers.map((barber) =>
      BarberMapper.toDomain(barber, nameByUserId.get(barber.userId) || barber.slug || 'Profissional', linksByBarberId.get(barber.id) ?? []),
    );
  }

  async findAll({ userId }: { userId?: string } = {}): Promise<Barber[]> {
    return this.hydrate(await this.barbers.findBy(userId ? { userId } : {}));
  }

  private async hydrate(barbers: BarberEntity[]): Promise<Barber[]> {
    if (!barbers.length) return [];

    const [users, links] = await Promise.all([
      this.users.find({ where: { id: In(barbers.map((b) => b.userId)) }, select: { id: true, name: true, avatar: true } }),
      this.links.findBy({ barberId: In(barbers.map((b) => b.id)) }),
    ]);

    const userById = new Map(users.map((u) => [u.id, u]));
    const linksByBarberId = Map.groupBy(links, (link) => link.barberId);

    return barbers.map((barber) => {
      const user = userById.get(barber.userId);

      return BarberMapper.toDomain(
        { ...barber, photo: barber.photo || user?.avatar || null },
        user?.name || barber.slug || 'Profissional',
        linksByBarberId.get(barber.id) ?? [],
      );
    });
  }

  find(): Promise<Barber[]> {
    return this.load({});
  }

  private async load(where: FindOptionsWhere<BarberEntity>): Promise<Barber[]> {
    const barbers = await this.barbers.findBy(where);
    if (!barbers.length) return [];

    return this.findActive();
  }

  async findById(id: string): Promise<Barber | null> {
    const entity = await this.barbers.findOneBy({ id });

    return entity ? (await this.hydrate([entity]))[0] : null;
  }
}
