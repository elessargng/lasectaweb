import type { Genero } from '../../../models/botc/catalogo/Genero';
import type { TraduccionPersonajeDto } from './TraduccionPersonajeDto';

/** Las traducciones de un idioma en un género, o sin género (null) si el idioma no los distingue. */
export interface VarianteTraduccionesDto {
  genero: Genero | null;
  traducciones: TraduccionPersonajeDto[];
}
