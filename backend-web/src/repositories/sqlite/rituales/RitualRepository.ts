import { BaseBDRepository } from '../../BaseBDRepository';
import type { RitualDto } from '../../../dto/rituales/RitualDto';
import type { RitualInputDto } from '../../../dto/rituales/RitualInputDto';
import type { NuevoRitualDto } from '../../../dto/rituales/NuevoRitualDto';
import type { IRitualRepository } from '../../../interfaces/repositories/rituales/IRitualRepository';

const SELECT_RITUAL = `
  SELECT r.*, st.username AS storytellerUsername, cb.username AS createdByUsername
    FROM rituals r
    LEFT JOIN users st ON r.storytellerId = st.id
    LEFT JOIN users cb ON r.createdBy = cb.id
`;

export class RitualRepository extends BaseBDRepository implements IRitualRepository {
  /**
   * Rituales que pueden caer en el intervalo [from, to): los que empiezan
   * dentro, las jornadas de varios días que empezaron antes y siguen abiertas,
   * y las series periódicas que ya empezaron y no han terminado. Las
   * repeticiones concretas las calcula quien las muestra.
   */
  async listBetween(from: string, to: string): Promise<RitualDto[]> {
    const rows = await this.bd.todas<any>(
      `${SELECT_RITUAL}
        WHERE r.startsAt < ?
          AND (
            (r.recurrenceDays IS NULL AND r.recurrenceMonths IS NULL AND COALESCE(r.endsAt, r.startsAt) >= ?)
            OR ((r.recurrenceDays IS NOT NULL OR r.recurrenceMonths IS NOT NULL)
                AND (r.recurrenceUntil IS NULL OR r.recurrenceUntil >= ?))
          )
        ORDER BY r.startsAt ASC`,
      [to, from, from]
    );
    return rows.map((row) => this.mapRow(row));
  }

  /** Los eventos con alguna foto, del más reciente al más antiguo (para la línea de tiempo). */
  async listWithPhotos(): Promise<RitualDto[]> {
    const rows = await this.bd.todas<any>(
      `${SELECT_RITUAL}
        WHERE r.type IN ('jornada', 'partida_presencial') AND EXISTS (SELECT 1 FROM ritual_photos p WHERE p.ritualId = r.id)
        ORDER BY r.startsAt DESC`
    );
    return rows.map((row) => this.mapRow(row));
  }

  async findById(id: string): Promise<RitualDto | undefined> {
    const row = await this.bd.una<any>(`${SELECT_RITUAL} WHERE r.id = ?`, [id]);
    return row ? this.mapRow(row) : undefined;
  }

  async create(ritual: NuevoRitualDto): Promise<void> {
    const { id, createdBy, villacuervos, ...input } = ritual;
    await this.bd.ejecutar(
      `INSERT INTO rituals
         (id, type, managedBy, title, description, startsAt, endsAt, location, link,
          scriptName, maxPlayers, storytellerId, recurrenceDays, recurrenceMonths, recurrenceUntil,
          villacuervosPlayId, villacuervosSlug, signupsInLaSecta, managedSignups, status, createdBy, createdAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        input.type,
        input.managedBy ?? null,
        input.title,
        input.description ?? null,
        input.startsAt,
        input.endsAt ?? null,
        input.location ?? null,
        input.link ?? null,
        input.scriptName ?? null,
        input.maxPlayers ?? null,
        input.storytellerId ?? null,
        input.recurrenceDays ?? null,
        input.recurrenceMonths ?? null,
        input.recurrenceUntil ?? null,
        villacuervos?.playId ?? null,
        villacuervos?.slug ?? null,
        input.signupsInLaSecta ? 1 : 0,
        input.managedSignups ? 1 : 0,
        input.status ?? 'programado',
        createdBy,
        new Date().toISOString()
      ]
    );
  }

  async update(id: string, input: RitualInputDto): Promise<void> {
    await this.bd.ejecutar(
      `UPDATE rituals
          SET type = ?, managedBy = ?, title = ?, description = ?, startsAt = ?, endsAt = ?,
              location = ?, link = ?, scriptName = ?, maxPlayers = ?, storytellerId = ?,
              recurrenceDays = ?, recurrenceMonths = ?, recurrenceUntil = ?, signupsInLaSecta = ?, managedSignups = ?, status = ?, updatedAt = ?
        WHERE id = ?`,
      [
        input.type,
        input.managedBy ?? null,
        input.title,
        input.description ?? null,
        input.startsAt,
        input.endsAt ?? null,
        input.location ?? null,
        input.link ?? null,
        input.scriptName ?? null,
        input.maxPlayers ?? null,
        input.storytellerId ?? null,
        input.recurrenceDays ?? null,
        input.recurrenceMonths ?? null,
        input.recurrenceUntil ?? null,
        input.signupsInLaSecta ? 1 : 0,
        input.managedSignups ? 1 : 0,
        input.status ?? 'programado',
        new Date().toISOString(),
        id
      ]
    );
  }

  async delete(id: string): Promise<void> {
    await this.bd.ejecutar('DELETE FROM rituals WHERE id = ?', [id]);
  }

  private mapRow(row: any): RitualDto {
    return {
      id: row.id,
      type: row.type,
      managedBy: row.managedBy ?? undefined,
      title: row.title,
      description: row.description ?? undefined,
      startsAt: row.startsAt,
      endsAt: row.endsAt ?? undefined,
      location: row.location ?? undefined,
      link: row.link ?? undefined,
      scriptName: row.scriptName ?? undefined,
      maxPlayers: row.maxPlayers ?? undefined,
      storytellerId: row.storytellerId ?? undefined,
      storytellerUsername: row.storytellerUsername ?? undefined,
      recurrenceDays: row.recurrenceDays ?? undefined,
      recurrenceMonths: row.recurrenceMonths ?? undefined,
      recurrenceUntil: row.recurrenceUntil ?? undefined,
      villacuervosPlayId: row.villacuervosPlayId ?? undefined,
      villacuervosSlug: row.villacuervosSlug ?? undefined,
      signupsInLaSecta: row.signupsInLaSecta ? true : undefined,
      managedSignups: row.managedSignups ? true : undefined,
      status: row.status,
      createdBy: row.createdBy,
      createdByUsername: row.createdByUsername ?? undefined,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt ?? undefined,
      source: 'secta'
    };
  }
}
