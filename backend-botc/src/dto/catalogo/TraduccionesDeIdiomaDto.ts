import type { IdiomaDto } from './IdiomaDto';
import type { TraduccionPersonajeDto } from './TraduccionPersonajeDto';

/** Las traducciones de un idioma (en un género, si los distingue). */
export interface TraduccionesDeIdiomaDto {
  idioma: IdiomaDto;
  traducciones: TraduccionPersonajeDto[];
}
