import { TareaProgramada } from '@lasecta/backend-comun/config/TareaProgramada';
import { leerConfigPersonajes } from './config/personajes';
import { leerConfigSalas } from './config/salas';
import { SincronizacionCatalogoService } from './services/catalogo/SincronizacionCatalogoService';

/** Lo que se limpia de vez en cuando: las salas vacías (ver SalasService.limpiarVacias). */
interface Limpiable {
  limpiarVacias(): Promise<void>;
}

/** Lo que se hace al arrancar (con la base de datos ya abierta) y lo que se repite después. */
export async function arrancarTareas(salas: Limpiable): Promise<void> {
  // Las salas que llevan demasiado sin nadie se cierran solas
  new TareaProgramada('SalasVacias', leerConfigSalas().cronLimpieza, () => salas.limpiarVacias()).iniciar();
  // El catálogo: una vez por semana y, al arrancar, lo que esté caducado o no haya
  const catalogo = new SincronizacionCatalogoService();
  new TareaProgramada('SincronizacionPersonajes', leerConfigPersonajes().cronSincronizacion, () =>
    catalogo.sincronizar(false),
  ).iniciar();
  void catalogo.sincronizar(true);
}
