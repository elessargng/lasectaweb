import type { ReglaDjinnDto } from '../../../../dto/botc/catalogo/ReglaDjinnDto';

/** De dónde salen las reglas del Djinn (hoy, Villacuervos): la sincronización no sabe cuál es. */
export interface IFuenteDjinnRepository {
  /** Todas las reglas de la fuente, ya en nuestro modelo. */
  obtenerReglas(): Promise<ReglaDjinnDto[]>;
}
