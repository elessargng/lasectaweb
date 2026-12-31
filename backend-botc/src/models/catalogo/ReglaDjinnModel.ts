import type { IDjinnRepository } from '../../interfaces/repositories/catalogo/IDjinnRepository';
import type { ReglaDjinnDto } from '../../dto/catalogo/ReglaDjinnDto';
import { copiaVigente } from './sincronizaciones';
import { reglaConNombresDeLaSecta } from './versionesLaSecta';

/** Las reglas del Djinn: la copia local que se sincroniza con su fuente. */
export class ReglaDjinnModel {
  constructor(private readonly djinn: IDjinnRepository) {}

  /** Las de los pares que forman estos personajes, con los nombres de La Secta (se guardan como en la fuente). */
  async entre(personajes: string[]): Promise<ReglaDjinnDto[]> {
    return (await this.djinn.entrePersonajes(personajes)).map(reglaConNombresDeLaSecta);
  }

  /** Si se sincronizaron hace `vigenciaMs` o menos (si no hay ninguna, no). */
  async vigente(vigenciaMs: number): Promise<boolean> {
    return copiaVigente(await this.djinn.ultimaSincronizacion(), vigenciaMs);
  }

  /** Sustituye todas, de una vez. */
  reemplazarTodas(reglas: ReglaDjinnDto[], sincronizadoEn: string): Promise<void> {
    return this.djinn.reemplazarTodas(reglas, sincronizadoEn);
  }
}
