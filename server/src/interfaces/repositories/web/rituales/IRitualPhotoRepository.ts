import type { RitualPhotoDto } from '../../../../dto/web/rituales/RitualPhotoDto';
import type { RitualPhotoEnDto } from '../../../../dto/web/rituales/RitualPhotoEnDto';

/** Las fotos de los eventos. */
export interface IRitualPhotoRepository {
  /** Las fotos de esos eventos, en el orden en que se subieron. */
  listForRituals(ritualIds: string[]): Promise<Map<string, RitualPhotoDto[]>>;
  findById(id: string): Promise<RitualPhotoEnDto | undefined>;
  /** Cuántas ha subido alguien a un evento. */
  countByUser(ritualId: string, userId: string): Promise<number>;
  /** Añade fotos a un evento, todas o ninguna. */
  add(ritualId: string, photos: RitualPhotoDto[]): Promise<void>;
  setPublic(id: string, isPublic: boolean): Promise<void>;
  delete(id: string): Promise<void>;
}
