import { GetBookingSettingsResponseDTO, toGetBookingSettingsResponse } from '@/modules/settings/application/dtos/GetBookingSettingsDTO';
import { SaveBookingSettingsDTO } from '@/modules/settings/application/dtos/SaveBookingSettingsDTO';
import { BookingSettings } from '@/modules/settings/domain/entities/BookingSettings';
import { ISettingsRepository } from '@/modules/settings/domain/repositories/SettingsRepositoryInterface';
import { IUnitRepository } from '@/modules/settings/domain/repositories/UnitRepositoryInterface';

import { Either, left, right } from '@/shared/core/Either';
import { NotFoundError } from '@/shared/errors/NotFoundError';
import { IUseCase } from '@/shared/interfaces/UseCaseInterface';
import { IAuditLogger } from '@/shared/providers/audit/AuditLoggerInterface';

export type SaveBookingSettingsOutput = Either<NotFoundError, GetBookingSettingsResponseDTO>;

export class SaveBookingSettingsUseCase implements IUseCase<SaveBookingSettingsDTO, SaveBookingSettingsOutput> {
  constructor(
    private readonly unitRepository: IUnitRepository,
    private readonly settingsRepository: ISettingsRepository,
    private readonly auditLogger: IAuditLogger,
  ) {}

  async execute({ actorId, ...values }: SaveBookingSettingsDTO): Promise<SaveBookingSettingsOutput> {
    const unit = await this.unitRepository.findPrimary();
    if (!unit) return left(new NotFoundError('Unidade'));

    const settings = BookingSettings.create(values);
    const settingsId = await this.settingsRepository.saveBooking(unit.id, settings);

    await this.auditLogger.log({ actorId, action: 'settings.booking.update', entity: 'settings', entityId: settingsId });

    return right(toGetBookingSettingsResponse(settings));
  }
}
