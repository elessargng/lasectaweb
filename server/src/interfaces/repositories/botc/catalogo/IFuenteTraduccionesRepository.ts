import type { Genero } from '../../../../models/botc/catalogo/Genero';
import type { IdiomaDto } from '../../../../dto/botc/catalogo/IdiomaDto';
import type { TraduccionPersonajeDto } from '../../../../dto/botc/catalogo/TraduccionPersonajeDto';

/** De dónde salen las traducciones de los personajes (hoy, Villacuervos): la sincronización no sabe cuál es. */
export interface IFuenteTraduccionesRepository {
  /** Los idiomas (paquetes de traducción) que ofrece la fuente, ya en nuestro modelo. */
  obtenerIdiomas(): Promise<IdiomaDto[]>;
  /**
   * Las traducciones de un idioma, ya en nuestro modelo: en un género, o null
   * para los idiomas que no los distinguen.
   */
  obtenerTraducciones(idiomaId: string, genero: Genero | null): Promise<TraduccionPersonajeDto[]>;
}
