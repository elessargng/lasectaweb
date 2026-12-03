import { BaseBDRepository } from '../../../BaseBDRepository';
import type { RitualAttendeeDto } from '../../../../dto/web/rituales/RitualAttendeeDto';
import type { InscripcionRitualDto } from '../../../../dto/web/rituales/InscripcionRitualDto';
import type { IRitualSignupRepository } from '../../../../interfaces/repositories/web/rituales/IRitualSignupRepository';

export class RitualSignupRepository extends BaseBDRepository implements IRitualSignupRepository {
  /** La gente apuntada a esos rituales, en el orden en que se apuntó. */
  async listForRituals(ritualIds: string[]): Promise<Map<string, RitualAttendeeDto[]>> {
    const byRitual = new Map<string, RitualAttendeeDto[]>();
    if (ritualIds.length === 0) return byRitual;

    const rows = await this.bd.todas<any>(
      `SELECT s.ritualId, s.occurrence, s.userId, s.createdAt, u.username, u.profilePicture
         FROM ritual_signups s
         JOIN users u ON u.id = s.userId
        WHERE s.ritualId IN (${ritualIds.map(() => '?').join(', ')})
        ORDER BY s.id ASC`,
      ritualIds
    );
    for (const row of rows) {
      if (!byRitual.has(row.ritualId)) byRitual.set(row.ritualId, []);
      byRitual.get(row.ritualId)!.push({
        occurrence: row.occurrence,
        userId: row.userId,
        username: row.username,
        profilePicture: row.profilePicture ?? undefined,
        signedUpAt: row.createdAt
      });
    }
    return byRitual;
  }

  /** Apunta a alguien. Devuelve false si ya estaba apuntado. */
  async add({ ritualId, occurrence, userId }: InscripcionRitualDto): Promise<boolean> {
    const result = await this.bd.ejecutar(
      `INSERT OR IGNORE INTO ritual_signups (ritualId, occurrence, userId, createdAt) VALUES (?, ?, ?, ?)`,
      [ritualId, occurrence, userId, new Date().toISOString()]
    );
    return result.cambios > 0;
  }

  /** Desapunta a alguien. Devuelve false si no estaba apuntado. */
  async remove({ ritualId, occurrence, userId }: InscripcionRitualDto): Promise<boolean> {
    const result = await this.bd.ejecutar(
      'DELETE FROM ritual_signups WHERE ritualId = ? AND occurrence = ? AND userId = ?',
      [ritualId, occurrence, userId]
    );
    return result.cambios > 0;
  }
}
