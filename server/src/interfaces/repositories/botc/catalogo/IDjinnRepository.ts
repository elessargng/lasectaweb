import type { ReglaDjinnDto } from '../../../../dto/botc/catalogo/ReglaDjinnDto';

/** Las reglas del Djinn (la copia local). Solo guarda y lee: no sabe de dónde vienen. */
export interface IDjinnRepository {
  /** Las reglas entre dos de estos personajes. */
  entrePersonajes(ids: string[]): Promise<ReglaDjinnDto[]>;
  /** Cuándo se sincronizó por última vez, o null si no hay ninguna regla. */
  ultimaSincronizacion(): Promise<Date | null>;
  /** Sustituye todas las reglas por estas, de una vez (si algo falla, se quedan las anteriores). */
  reemplazarTodas(reglas: ReglaDjinnDto[], sincronizadoEn: string): Promise<void>;
}
