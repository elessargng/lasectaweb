import { BaseBDRepository } from '../../../BaseBDRepository';
import type { IDjinnRepository } from '../../../../interfaces/repositories/botc/catalogo/IDjinnRepository';
import type { ReglaDjinnDto } from '../../../../dto/botc/catalogo/ReglaDjinnDto';

/**
 * Las reglas del Djinn (tabla reglas_djinn), copia local de las de la fuente.
 * Solo guarda y lee: no sabe de dónde vienen ni cómo se sincronizan.
 */
export class DjinnRepository extends BaseBDRepository implements IDjinnRepository {
  /** Las reglas entre dos de estos personajes (las dos mitades del par, entre los ids). */
  async entrePersonajes(ids: string[]): Promise<ReglaDjinnDto[]> {
    if (ids.length < 2) return [];
    const marcas = ids.map(() => '?').join(', ');
    const filas = await this.bd.todas<any>(
      `SELECT * FROM reglas_djinn WHERE personajeA IN (${marcas}) AND personajeB IN (${marcas})
       ORDER BY personajeA, personajeB`,
      [...ids, ...ids],
    );
    return filas.map((f) => ({ personajes: [f.personajeA, f.personajeB], texto: f.texto }));
  }

  /** Cuándo se sincronizó por última vez, o null si no hay ninguna regla. */
  async ultimaSincronizacion(): Promise<Date | null> {
    const fila = await this.bd.una<{ ultima: string | null }>('SELECT MAX(sincronizadoEn) AS ultima FROM reglas_djinn');
    return fila?.ultima ? new Date(fila.ultima) : null;
  }

  /**
   * Sustituye todas las reglas por estas, de una vez (si algo falla a medias, se
   * quedan las anteriores). Un par repetido se queda con la primera.
   */
  async reemplazarTodas(reglas: ReglaDjinnDto[], sincronizadoEn: string): Promise<void> {
    await this.bd.transaccion(async (bd) => {
      await bd.ejecutar('DELETE FROM reglas_djinn');
      for (const r of reglas) {
        await bd.ejecutar(
          `INSERT INTO reglas_djinn (personajeA, personajeB, texto, sincronizadoEn) VALUES (?, ?, ?, ?)
           ON CONFLICT(personajeA, personajeB) DO NOTHING`,
          [r.personajes[0], r.personajes[1], r.texto, sincronizadoEn],
        );
      }
    });
  }
}
