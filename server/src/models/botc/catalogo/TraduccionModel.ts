import type { IIdiomaRepository } from '../../../interfaces/repositories/botc/catalogo/IIdiomaRepository';
import type { ITraduccionRepository } from '../../../interfaces/repositories/botc/catalogo/ITraduccionRepository';
import type { IdiomaDto } from '../../../dto/botc/catalogo/IdiomaDto';
import type { TraduccionPersonajeDto } from '../../../dto/botc/catalogo/TraduccionPersonajeDto';
import type { VarianteTraduccionesDto } from '../../../dto/botc/catalogo/VarianteTraduccionesDto';
import type { Genero } from './Genero';
import { copiaVigente } from './sincronizaciones';

/** Los idiomas en los que se pueden ver los personajes y sus traducciones (la copia local). */
export class TraduccionModel {
  constructor(
    private readonly idiomas: IIdiomaRepository,
    private readonly traducciones: ITraduccionRepository,
  ) {}

  /** Los idiomas traducidos, por nombre (sin el original). */
  idiomasTraducidos(): Promise<IdiomaDto[]> {
    return this.idiomas.listar();
  }

  idioma(id: string): Promise<IdiomaDto | undefined> {
    return this.idiomas.buscar(id);
  }

  /** Si los idiomas se sincronizaron hace `vigenciaMs` o menos (si no hay ninguno, no). */
  async vigente(vigenciaMs: number): Promise<boolean> {
    return copiaVigente(await this.idiomas.ultimaSincronizacion(), vigenciaMs);
  }

  guardarIdioma(idioma: IdiomaDto, sincronizadoEn: string): Promise<void> {
    return this.idiomas.guardar(idioma, sincronizadoEn);
  }

  /** Las de ese género o, si el idioma no distingue géneros, las únicas que tiene. */
  deIdioma(idiomaId: string, genero: Genero): Promise<TraduccionPersonajeDto[]> {
    return this.traducciones.deIdioma(idiomaId, genero);
  }

  /** Sustituye todas las de un idioma, de una vez. */
  reemplazarDeIdioma(idiomaId: string, variantes: VarianteTraduccionesDto[]): Promise<void> {
    return this.traducciones.reemplazarDeIdioma(idiomaId, variantes);
  }
}
