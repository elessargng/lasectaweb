import { leerConfigPersonajes } from '../../../config/personajes';
import { RegistroSincronizacionesService } from './RegistroSincronizacionesService';
import { SincronizacionPersonajesService } from './SincronizacionPersonajesService';
import { SincronizacionTraduccionesService } from './SincronizacionTraduccionesService';
import { SincronizacionDjinnService } from './SincronizacionDjinnService';

/**
 * El catálogo de personajes, sus traducciones y las reglas del Djinn: copia local
 * sincronizada con Villacuervos. Se sincronizan uno detrás de otro (así no se le
 * pide todo a la vez) y cada uno apunta en el registro cómo ha ido, para avisar en
 * la gestión si falla; si falla, la web sigue con la última copia buena.
 */
export class SincronizacionCatalogoService {
  constructor(
    private registro = new RegistroSincronizacionesService(),
    private personajes = new SincronizacionPersonajesService(),
    private traducciones = new SincronizacionTraduccionesService(),
    private djinn = new SincronizacionDjinnService(),
    private vigenciaMs = leerConfigPersonajes().vigenciaMs,
  ) {}

  /** Todo, o (soloSiCaducada) solo lo que esté caducado o no haya. */
  async sincronizar(soloSiCaducada: boolean): Promise<void> {
    await this.sincronizarPersonajes(soloSiCaducada);
    await this.sincronizarTraducciones(soloSiCaducada);
    await this.sincronizarDjinn(soloSiCaducada);
  }

  private sincronizarPersonajes(soloSiCaducada: boolean): Promise<void> {
    return this.registro
      .registrar('personajes', () =>
        soloSiCaducada ? this.personajes.sincronizarSiCaducada(this.vigenciaMs) : this.personajes.sincronizar(),
      )
      .then((r) => {
        if (r) console.log(`[SincronizacionPersonajes] ${r.personajes} personajes, ${r.iconosDescargados} iconos descargados.`);
      })
      .catch((e) => console.error('[SincronizacionPersonajes] Error; se sigue con la copia actual:', e));
  }

  private sincronizarTraducciones(soloSiCaducada: boolean): Promise<void> {
    return this.registro
      .registrar(
        'traducciones',
        () => (soloSiCaducada ? this.traducciones.sincronizarSiCaducada(this.vigenciaMs) : this.traducciones.sincronizar()),
        (r) => (r.fallidos.length ? `No se han podido actualizar: ${r.fallidos.join(', ')}.` : null),
      )
      .then((r) => {
        if (r)
          console.log(
            `[SincronizacionTraducciones] ${r.idiomas} idiomas, ${r.traducciones} traducciones` +
              (r.fallidos.length ? `; sin actualizar: ${r.fallidos.join(', ')}.` : '.'),
          );
      })
      .catch((e) => console.error('[SincronizacionTraducciones] Error; se sigue con la copia actual:', e));
  }

  private sincronizarDjinn(soloSiCaducada: boolean): Promise<void> {
    return this.registro
      .registrar('djinn', () => (soloSiCaducada ? this.djinn.sincronizarSiCaducada(this.vigenciaMs) : this.djinn.sincronizar()))
      .then((r) => {
        if (r) console.log(`[SincronizacionDjinn] ${r.reglas} reglas del Djinn.`);
      })
      .catch((e) => console.error('[SincronizacionDjinn] Error; se sigue con la copia actual:', e));
  }
}
