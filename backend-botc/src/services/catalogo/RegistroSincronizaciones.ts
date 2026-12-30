import type { SincronizacionModel } from '../../models/catalogo/SincronizacionModel';
import { SINCRONIZACIONES, mensajeDeError, type IdSincronizacion, type ResultadoCopia } from '../../models/catalogo/sincronizaciones';

/**
 * Apunta cómo va cada sincronización (cuándo se intentó, cuándo salió bien y por
 * qué falló), para avisar en la gestión. Envuelve la tarea sin saber qué hace: es
 * una clase común de la sincronización del catálogo, no un servicio.
 */
export class RegistroSincronizaciones {
  private readonly enCurso = new Set<IdSincronizacion>();

  constructor(private readonly registro: SincronizacionModel) {}

  /**
   * Hace la tarea (si no se está haciendo ya) y apunta cómo ha ido. Si la tarea no
   * hace nada (devuelve null: la copia no ha caducado), no se apunta. Si falla, se
   * apunta el fallo y no se lanza: se sigue con la copia que hubiera.
   */
  async vigilar(id: IdSincronizacion, tarea: () => Promise<ResultadoCopia | null>): Promise<void> {
    if (this.enCurso.has(id)) return;
    this.enCurso.add(id);
    await this.intentar(id, tarea).catch((e) => this.fallo(id, e));
    this.enCurso.delete(id);
  }

  private async intentar(id: IdSincronizacion, tarea: () => Promise<ResultadoCopia | null>): Promise<void> {
    const resultado = await tarea();
    if (!resultado) return;
    console.log(`[Sincronizacion] ${SINCRONIZACIONES[id]}: ${resultado.resumen}`);
    await this.apuntar(id, resultado.problema);
  }

  private fallo(id: IdSincronizacion, e: unknown): Promise<void> {
    console.error(`[Sincronizacion] ${SINCRONIZACIONES[id]}: error; se sigue con la copia actual:`, e);
    return this.apuntar(id, mensajeDeError(e));
  }

  private async apuntar(id: IdSincronizacion, error: string | null): Promise<void> {
    const ahora = new Date().toISOString();
    const apunte = error ? this.registro.fallo(id, ahora, error) : this.registro.exito(id, ahora);
    await apunte.catch((e) => console.error(`[Sincronizacion] No se ha podido apuntar «${id}»:`, e));
  }
}
