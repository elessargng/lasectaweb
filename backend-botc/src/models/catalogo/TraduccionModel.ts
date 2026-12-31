import type { IIdiomaRepository } from '../../interfaces/repositories/catalogo/IIdiomaRepository';
import type { ITraduccionRepository } from '../../interfaces/repositories/catalogo/ITraduccionRepository';
import type { IdiomaDto } from '../../dto/catalogo/IdiomaDto';
import type { TraduccionPersonajeDto } from '../../dto/catalogo/TraduccionPersonajeDto';
import type { VarianteTraduccionesDto } from '../../dto/catalogo/VarianteTraduccionesDto';
import type { Genero } from './Genero';
import { copiaVigente } from './sincronizaciones';
import { IDIOMAS_GUARDADOS } from './versionesLaSecta';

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

  /** Si están todos los idiomas que tiene que haber (las versiones de La Secta y sus paquetes). */
  async completos(): Promise<boolean> {
    const hay = new Set((await this.idiomas.listar()).map((i) => i.id));
    return IDIOMAS_GUARDADOS.every((id) => hay.has(id));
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
