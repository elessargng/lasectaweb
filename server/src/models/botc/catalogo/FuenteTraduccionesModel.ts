import type { IFuenteTraduccionesRepository } from '../../../interfaces/repositories/botc/catalogo/IFuenteTraduccionesRepository';
import type { IdiomaDto } from '../../../dto/botc/catalogo/IdiomaDto';
import type { TraduccionPersonajeDto } from '../../../dto/botc/catalogo/TraduccionPersonajeDto';
import type { Genero } from './Genero';

/** La fuente de las traducciones de los personajes, sea cual sea (ver IFuenteTraduccionesRepository). */
export class FuenteTraduccionesModel {
  constructor(private readonly fuente: IFuenteTraduccionesRepository) {}

  idiomas(): Promise<IdiomaDto[]> {
    return this.fuente.obtenerIdiomas();
  }

  /** Las de un idioma en un género (null si no los distingue). */
  traducciones(idiomaId: string, genero: Genero | null): Promise<TraduccionPersonajeDto[]> {
    return this.fuente.obtenerTraducciones(idiomaId, genero);
  }
}
