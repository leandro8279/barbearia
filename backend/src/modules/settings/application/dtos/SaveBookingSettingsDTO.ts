import type { BookingSettingsProps } from '@/modules/settings/domain/entities/BookingSettings';

export interface SaveBookingSettingsDTO extends BookingSettingsProps {
  actorId: string;
}
