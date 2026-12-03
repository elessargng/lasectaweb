import { BaseBDRepository } from '../../../BaseBDRepository';
import type { IBolsasRecientesRepository } from '../../../../interfaces/repositories/botc/sala/IBolsasRecientesRepository';

/** Las bolsas que ha montado el narrador virtual en las últimas partidas de cada usuario. */
export class BolsasRecientesRepository extends BaseBDRepository implements IBolsasRecientesRepository {
  /** Las `cuantas` últimas suyas, la más reciente primero (cada una, sus personajes). */
  async de(userId: string, cuantas: number): Promise<string[][]> {
    const filas = await this.bd.todas<{ personajes: string }>(
      'SELECT personajes FROM narrador_bolsas_recientes WHERE userId = ? ORDER BY id DESC LIMIT ?',
      [userId, cuantas],
    );
    return filas.map((f) => JSON.parse(f.personajes) as string[]);
  }

  /** Apunta una y borra las que ya no están entre las `cuantas` últimas. */
  async apuntar(userId: string, personajes: string[], cuantas: number): Promise<void> {
    await this.bd.ejecutar('INSERT INTO narrador_bolsas_recientes (userId, personajes, creadaEn) VALUES (?, ?, ?)', [
      userId,
      JSON.stringify(personajes),
      new Date().toISOString(),
    ]);
    await this.bd.ejecutar(
      `DELETE FROM narrador_bolsas_recientes WHERE userId = ? AND id NOT IN
         (SELECT id FROM narrador_bolsas_recientes WHERE userId = ? ORDER BY id DESC LIMIT ?)`,
      [userId, userId, cuantas],
    );
  }
}
