import type { RitualPhotoDto } from './RitualPhotoDto';

/** Una foto con el evento al que pertenece. */
export interface RitualPhotoEnDto extends RitualPhotoDto {
  ritualId: string;
}
