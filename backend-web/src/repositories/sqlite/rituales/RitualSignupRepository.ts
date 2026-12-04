import { BaseBDRepository } from '../../BaseBDRepository';
import type { InscripcionGuardadaDto } from '../../../dto/rituales/InscripcionGuardadaDto';
import type { InscripcionRitualDto } from '../../../dto/rituales/InscripcionRitualDto';
import type { IRitualSignupRepository } from '../../../interfaces/repositories/rituales/IRitualSignupRepository';

export class RitualSignupRepository extends BaseBDRepository implements IRitualSignupRepository {
  /** La gente apuntada a esos rituales, en el orden en que se apuntó. */
  async listForRituals(ritualIds: string[]): Promise<Map<string, InscripcionGuardadaDto[]>> {
    const byRitual = new Map<string, InscripcionGuardadaDto[]>();
    if (ritualIds.length === 0) return byRitual;

    const rows = await this.bd.todas<any>(
      `SELECT s.ritualId, s.occurrence, s.userId, s.createdAt, s.acceptedAt, s.acceptedSeq, u.username, u.profilePicture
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
        signedUpAt: row.createdAt,
        acceptedAt: row.acceptedAt ?? undefined,
        acceptedSeq: row.acceptedSeq ?? undefined
      });
    }
    return byRitual;
  }

  /** La inscripción de alguien, si la tiene. */
  async find({ ritualId, occurrence, userId }: InscripcionRitualDto): Promise<{ acceptedAt?: string } | undefined> {
    const row = await this.bd.una<any>(
      'SELECT acceptedAt FROM ritual_signups WHERE ritualId = ? AND occurrence = ? AND userId = ?',
      [ritualId, occurrence, userId]
    );
    return row ? { acceptedAt: row.acceptedAt ?? undefined } : undefined;
  }

  /** Apunta a alguien. Devuelve false si ya estaba apuntado. */
  async add({ ritualId, occurrence, userId }: InscripcionRitualDto): Promise<boolean> {
    const result = await this.bd.ejecutar(
      `INSERT OR IGNORE INTO ritual_signups (ritualId, occurrence, userId, createdAt) VALUES (?, ?, ?, ?)`,
      [ritualId, occurrence, userId, new Date().toISOString()]
    );
    return result.cambios > 0;
  }

  /**
   * Da por aceptada la inscripción de alguien (y la crea si no la había pedido), detrás
   * de las ya aceptadas. Devuelve false si ya estaba aceptada.
   */
  async accept({ ritualId, occurrence, userId }: InscripcionRitualDto): Promise<boolean> {
    const now = new Date().toISOString();
    // Cada sentencia es atómica por sí misma (y el número de orden se calcula dentro del
    // UPDATE): sin transacción explícita, que en la conexión compartida chocaría con otras.
    await this.bd.ejecutar(
      `INSERT OR IGNORE INTO ritual_signups (ritualId, occurrence, userId, createdAt) VALUES (?, ?, ?, ?)`,
      [ritualId, occurrence, userId, now]
    );
    const result = await this.bd.ejecutar(
      `UPDATE ritual_signups
          SET acceptedAt = ?,
              acceptedSeq = (SELECT COALESCE(MAX(acceptedSeq), 0) + 1 FROM ritual_signups WHERE ritualId = ? AND occurrence = ?)
        WHERE ritualId = ? AND occurrence = ? AND userId = ? AND acceptedAt IS NULL`,
      [now, ritualId, occurrence, ritualId, occurrence, userId]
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
