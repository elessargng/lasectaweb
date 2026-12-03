import { DjinnRepository } from '../../../repositories/sqlite/botc/catalogo/DjinnRepository';
import type { IDjinnRepository } from '../../../interfaces/repositories/botc/catalogo/IDjinnRepository';
import { ReglaDjinnModel } from '../../../models/botc/catalogo/ReglaDjinnModel';
import { FuenteDjinn } from './FuenteDjinn';
import { VillacuervosRepository } from '../../../repositories/api/comun/VillacuervosRepository';
import { VillacuervosFuenteDjinn } from '../../../infra/villacuervos/VillacuervosFuenteDjinn';

/** Resultado de una sincronización. */
export interface ResultadoSincronizacionDjinn {
  reglas: number;
}

/**
 * Mantiene al día la copia local de las reglas del Djinn con su fuente. Si la
 * fuente falla o no devuelve nada, no se toca la copia; si no, se sustituye
 * entera (las reglas cambian de texto y desaparecen con las erratas).
 *
 * No sabe de cuándo se ejecuta (eso es de TareaProgramada) ni de qué fuente
 * concreta se trata.
 */
export class SincronizacionDjinnService {
  private enCurso = false;
  private readonly djinn: ReglaDjinnModel;

  constructor(
    private fuente: FuenteDjinn = new VillacuervosFuenteDjinn(new VillacuervosRepository()),
    repositorio: IDjinnRepository = new DjinnRepository(),
  ) {
    this.djinn = new ReglaDjinnModel(repositorio);
  }

  /** Sincroniza si no hay reglas o la última sincronización tiene más de `vigenciaMs`. */
  async sincronizarSiCaducada(vigenciaMs: number): Promise<ResultadoSincronizacionDjinn | null> {
    if (await this.djinn.vigente(vigenciaMs)) return null;
    return this.sincronizar();
  }

  async sincronizar(): Promise<ResultadoSincronizacionDjinn> {
    if (this.enCurso) return { reglas: 0 };
    this.enCurso = true;
    try {
      const reglas = await this.fuente.obtenerReglas();
      if (reglas.length === 0) throw new Error('la fuente no ha devuelto reglas del Djinn');
      await this.djinn.reemplazarTodas(reglas, new Date().toISOString());
      return { reglas: reglas.length };
    } finally {
      this.enCurso = false;
    }
  }
}
