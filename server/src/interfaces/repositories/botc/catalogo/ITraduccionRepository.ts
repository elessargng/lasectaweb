import type { Genero } from '../../../../models/botc/catalogo/Genero';
import type { TraduccionPersonajeDto } from '../../../../dto/botc/catalogo/TraduccionPersonajeDto';
import type { VarianteTraduccionesDto } from '../../../../dto/botc/catalogo/VarianteTraduccionesDto';

/** Las traducciones de los personajes, por idioma y género. Solo guarda y lee. */
export interface ITraduccionRepository {
  /** Las de ese género o, si el idioma no distingue géneros, las únicas que tiene. */
  deIdioma(idiomaId: string, genero: Genero): Promise<TraduccionPersonajeDto[]>;
  /** Sustituye todas las de un idioma por estas, de una vez (si algo falla, se quedan las anteriores). */
  reemplazarDeIdioma(idiomaId: string, variantes: VarianteTraduccionesDto[]): Promise<void>;
}
