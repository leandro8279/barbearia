import { Barber } from '@/modules/catalog/domain/entities/Barber';
import { IBarberRepository } from '@/modules/catalog/domain/repositories/BarberRepositoryInterface';
import { IServiceRepository } from '@/modules/catalog/domain/repositories/ServiceRepositoryInterface';
import {
  CreateTeamProfileDTO,
  CreateTeamProfileResponseDTO,
  toCreateTeamProfileResponse,
} from '@/modules/team/application/dtos/CreateTeamProfileDTO';
import { InvalidTeamServiceError } from '@/modules/team/application/errors/InvalidTeamServiceError';
import { PixKeyAlreadyExistsError } from '@/modules/team/application/errors/PixKeyAlreadyExistsError';
import { buildTeamInvitationEmail } from '@/modules/team/application/mail/teamInvitationEmail';
import { TEAM_INVITE_TTL_MS } from '@/modules/team/application/use-cases/InviteTeamUserUseCase';
import { ITeamRepository } from '@/modules/team/domain/repositories/TeamRepositoryInterface';
import { CpfAlreadyExistsError, EmailAlreadyExistsError, IUserRepository, PhoneAlreadyExistsError, User } from '@/modules/users';

import { Either, left, right } from '@/shared/core/Either';
import { IUseCase } from '@/shared/interfaces/UseCaseInterface';
import { IAuditLogger } from '@/shared/providers/audit/AuditLoggerInterface';
import { IMailProvider } from '@/shared/providers/mail/MailProviderInterface';
import { normalizeCpf } from '@/shared/utils/cpf';
import { normalizePhone } from '@/shared/utils/phone';
import { slugify } from '@/shared/utils/slug';

import { createHash, randomBytes } from 'node:crypto';

export type CreateTeamProfileError =
  | EmailAlreadyExistsError
  | PhoneAlreadyExistsError
  | CpfAlreadyExistsError
  | PixKeyAlreadyExistsError
  | InvalidTeamServiceError;
export type CreateTeamProfileOutput = Either<CreateTeamProfileError, CreateTeamProfileResponseDTO>;

export class CreateTeamProfileUseCase implements IUseCase<CreateTeamProfileDTO, CreateTeamProfileOutput> {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly teamRepository: ITeamRepository,
    private readonly barberRepository: IBarberRepository,
    private readonly serviceRepository: IServiceRepository,
    private readonly mailProvider: IMailProvider,
    private readonly auditLogger: IAuditLogger,
    private readonly inviteUrlBase: string,
  ) {}

  async execute({ actorId, services, specialties, ...data }: CreateTeamProfileDTO): Promise<CreateTeamProfileOutput> {
    const barbers = await this.barberRepository.findAll();

    const existing = await this.userRepository.findByEmail(data.email);
    if (existing && (existing.role !== 'barber' || barbers.some((barber) => barber.userId === existing.id))) {
      return left(new EmailAlreadyExistsError());
    }

    const phone = normalizePhone(data.phone) ?? data.phone.replace(/\D/g, '');
    const phoneOwner = await this.userRepository.findRegisteredByPhone(phone);
    if (phoneOwner && phoneOwner.id !== existing?.id) return left(new PhoneAlreadyExistsError());

    const pixKey = data.pixKey.toLowerCase();
    if (pixKey && barbers.some((barber) => barber.pixKey?.toLowerCase() === pixKey)) return left(new PixKeyAlreadyExistsError());

    const catalog = new Map((await this.serviceRepository.findAllActive()).map((service) => [service.id, service]));
    if (services.some(({ serviceId }) => !catalog.has(serviceId))) return left(new InvalidTeamServiceError());

    const profile = { name: data.name, phone, cpf: normalizeCpf(data.cpf) || null, avatar: data.photo || null, active: data.active };
    const user = existing ?? User.create({ ...profile, email: data.email, role: 'barber' });
    existing?.updateStaffProfile(profile);

    const slugs = new Set(barbers.map((barber) => barber.slug));
    const base = slugify(data.name);
    let slug = base;
    for (let n = 2; slugs.has(slug); n += 1) slug = `${base}-${n}`;

    const barber = Barber.create({
      userId: user.id,
      name: user.name,
      slug,
      bio: data.bio,
      specialties: [...new Set(specialties.filter(Boolean))],
      commissionServicePct: data.commissionServicePct,
      commissionProductPct: data.commissionProductPct,
      photo: data.photo || null,
      pixKey: data.pixKey || null,
      active: data.active,
      serviceLinks: services.map(({ serviceId, commissionPct }) => ({
        serviceId,
        commissionPct: commissionPct ?? catalog.get(serviceId)!.commissionPct,
      })),
    });

    const token = user.passwordHash ? null : randomBytes(32).toString('hex');
    const invite = token && { tokenHash: createHash('sha256').update(token).digest('hex'), expiresAt: new Date(Date.now() + TEAM_INVITE_TTL_MS) };

    try {
      await this.teamRepository.createProfile({ user, barber, invite: invite || null });
    } catch (error) {
      if (error instanceof EmailAlreadyExistsError || error instanceof PhoneAlreadyExistsError || error instanceof CpfAlreadyExistsError) {
        return left(error);
      }
      throw error;
    }

    await this.auditLogger.log({
      actorId,
      action: 'team.profile.create',
      entity: 'barbers',
      entityId: barber.id,
      details: { userId: user.id, serviceCount: barber.serviceLinks.length, invited: token !== null },
    });

    const sent = token ? await this.sendInvitation(data.email, token) : false;

    return right(toCreateTeamProfileResponse(barber, user, token && !sent ? token : null, sent));
  }

  private async sendInvitation(email: string, token: string): Promise<boolean> {
    try {
      await this.mailProvider.send({
        to: email,
        ...buildTeamInvitationEmail(`${this.inviteUrlBase}?token=${token}`, TEAM_INVITE_TTL_MS / 3_600_000),
      });
      return true;
    } catch {
      return false;
    }
  }
}
