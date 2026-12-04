import { BaseBDRepository } from '../../BaseBDRepository';
import type { RitualPhotoDto } from '../../../dto/rituales/RitualPhotoDto';
import type { RitualPhotoEnDto } from '../../../dto/rituales/RitualPhotoEnDto';
import type { IRitualPhotoRepository } from '../../../interfaces/repositories/rituales/IRitualPhotoRepository';

const SELECT_PHOTO = `
  SELECT p.*, u.username AS uploadedByUsername
    FROM ritual_photos p
    LEFT JOIN users u ON u.id = p.uploadedBy
`;

export class RitualPhotoRepository extends BaseBDRepository implements IRitualPhotoRepository {
  /** Las fotos de esos eventos, en el orden en que se subieron. */
  async listForRituals(ritualIds: string[]): Promise<Map<string, RitualPhotoDto[]>> {
    const byRitual = new Map<string, RitualPhotoDto[]>();
    if (ritualIds.length === 0) return byRitual;

    const rows = await this.bd.todas<any>(
      `${SELECT_PHOTO} WHERE p.ritualId IN (${ritualIds.map(() => '?').join(', ')}) ORDER BY p.createdAt ASC, p.id ASC`,
      ritualIds
    );
    for (const row of rows) {
      if (!byRitual.has(row.ritualId)) byRitual.set(row.ritualId, []);
      byRitual.get(row.ritualId)!.push(this.mapRow(row));
    }
    return byRitual;
  }

  async findById(id: string): Promise<RitualPhotoEnDto | undefined> {
    const row = await this.bd.una<any>(`${SELECT_PHOTO} WHERE p.id = ?`, [id]);
    return row ? { ...this.mapRow(row), ritualId: row.ritualId } : undefined;
  }

  /** Cuántas ha subido alguien a un evento. */
  async countByUser(ritualId: string, userId: string): Promise<number> {
    const row = await this.bd.una<{ n: number }>('SELECT COUNT(*) AS n FROM ritual_photos WHERE ritualId = ? AND uploadedBy = ?', [ritualId, userId]);
    return row?.n ?? 0;
  }

  async add(ritualId: string, photos: RitualPhotoDto[]): Promise<void> {
    await this.bd.transaccion(async (bd) => {
      for (const p of photos) {
        await bd.ejecutar(
          'INSERT INTO ritual_photos (id, ritualId, src, alt, public, uploadedBy, createdAt, occurrence) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          [p.id, ritualId, p.src, p.alt, p.public ? 1 : 0, p.uploadedBy, p.uploadedAt, p.occurrence ?? '']
        );
      }
    });
  }

  async setPublic(id: string, isPublic: boolean): Promise<void> {
    await this.bd.ejecutar('UPDATE ritual_photos SET public = ? WHERE id = ?', [isPublic ? 1 : 0, id]);
  }

  async delete(id: string): Promise<void> {
    await this.bd.ejecutar('DELETE FROM ritual_photos WHERE id = ?', [id]);
  }

  private mapRow(row: any): RitualPhotoDto {
    return {
      id: row.id,
      src: row.src,
      alt: row.alt,
      public: !!row.public,
      uploadedBy: row.uploadedBy,
      uploadedByUsername: row.uploadedByUsername ?? undefined,
      uploadedAt: row.createdAt,
      occurrence: row.occurrence || undefined
    };
  }
}
