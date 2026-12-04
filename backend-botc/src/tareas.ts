import { TareaProgramada } from '@lasecta/backend-comun/config/TareaProgramada';
import { leerConfigPersonajes } from './config/personajes';
import { SincronizacionCatalogoService } from './services/catalogo/SincronizacionCatalogoService';

/** Lo que se hace al arrancar (con la base de datos ya abierta) y lo que se repite después. */
export async function arrancarTareas(): Promise<void> {
  // El catálogo: una vez por semana y, al arrancar, lo que esté caducado o no haya
  const catalogo = new SincronizacionCatalogoService();
  new TareaProgramada('SincronizacionPersonajes', leerConfigPersonajes().cronSincronizacion, () =>
    catalogo.sincronizar(false),
  ).iniciar();
  void catalogo.sincronizar(true);
}
