import { BaseBDRepository } from '../../BaseBDRepository';
import type { Genero } from '../../../models/catalogo/Genero';
import type { ITraduccionRepository } from '../../../interfaces/repositories/catalogo/ITraduccionRepository';
import type { TraduccionPersonajeDto } from '../../../dto/catalogo/TraduccionPersonajeDto';
import type { VarianteTraduccionesDto } from '../../../dto/catalogo/VarianteTraduccionesDto';
import { TraduccionConsultas } from './TraduccionConsultas';
import { TraduccionFilas, type FilaTraduccion } from './TraduccionFilas';

/**
 * Las traducciones de los personajes, por idioma y género (tabla
 * traducciones_personajes; genero '' en los idiomas que no lo distinguen).
 * Solo guarda y lee.
 */
export class TraduccionRepository extends BaseBDRepository implements ITraduccionRepository {
  private readonly consultas = new TraduccionConsultas();
  private readonly filas = new TraduccionFilas();

  /** Las de ese género o, si el idioma no distingue géneros, las únicas que tiene. */
  async deIdioma(idiomaId: string, genero: Genero): Promise<TraduccionPersonajeDto[]> {
    return (await this.todasDe<FilaTraduccion>(this.consultas.deIdioma(idiomaId, genero))).map((f) => this.filas.aDto(f));
  }

  /**
   * Sustituye todas las traducciones de un idioma por estas variantes, de una
   * vez (si algo falla a medias, se quedan las anteriores).
   */
  async reemplazarDeIdioma(idiomaId: string, variantes: VarianteTraduccionesDto[]): Promise<void> {
    const crear = variantes.flatMap(({ genero, traducciones }) => traducciones.map((t) => this.consultas.crear(idiomaId, genero, this.filas.aFila(t))));
    await this.enTransaccion([this.consultas.borrarDeIdioma(idiomaId), ...crear]);
  }
}
