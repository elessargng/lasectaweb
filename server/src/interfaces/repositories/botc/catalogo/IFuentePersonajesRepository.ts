import type { PersonajeDeFuenteDto } from '../../../../dto/botc/catalogo/PersonajeDeFuenteDto';

/** De dónde salen los personajes del catálogo (hoy, Villacuervos): la sincronización no sabe cuál es. */
export interface IFuentePersonajesRepository {
  /** Todos los personajes de la fuente, ya en nuestro modelo. */
  obtenerPersonajes(): Promise<PersonajeDeFuenteDto[]>;
  /** Descarga un icono de la fuente; null si no existe (p. ej. no hay versión alternativa). */
  descargarIcono(url: string): Promise<Buffer | null>;
}
