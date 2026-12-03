import type { IDjinnRepository } from '../../../interfaces/repositories/botc/catalogo/IDjinnRepository';
import type { ReglaDjinnDto } from '../../../dto/botc/catalogo/ReglaDjinnDto';
import { copiaVigente } from './sincronizaciones';

/** Las reglas del Djinn: la copia local que se sincroniza con su fuente. */
export class ReglaDjinnModel {
  constructor(private readonly djinn: IDjinnRepository) {}

  /** Las de los pares que forman estos personajes. */
  entre(personajes: string[]): Promise<ReglaDjinnDto[]> {
    return this.djinn.entrePersonajes(personajes);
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
