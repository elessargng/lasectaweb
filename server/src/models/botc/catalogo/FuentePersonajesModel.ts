import type { IFuentePersonajesRepository } from '../../../interfaces/repositories/botc/catalogo/IFuentePersonajesRepository';
import type { PersonajeDeFuenteDto } from '../../../dto/botc/catalogo/PersonajeDeFuenteDto';

/** La fuente de los personajes del catálogo, sea cual sea (ver IFuentePersonajesRepository). */
export class FuentePersonajesModel {
  constructor(private readonly fuente: IFuentePersonajesRepository) {}

  personajes(): Promise<PersonajeDeFuenteDto[]> {
    return this.fuente.obtenerPersonajes();
  }

  /** Un icono de la fuente; null si no existe. */
  icono(url: string): Promise<Buffer | null> {
    return this.fuente.descargarIcono(url);
  }
}
