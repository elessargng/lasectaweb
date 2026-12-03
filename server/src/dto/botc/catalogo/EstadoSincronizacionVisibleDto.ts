import type { IdSincronizacion } from '../../../models/botc/catalogo/sincronizaciones';

/** El estado de una sincronización para enseñarlo (fechas en ISO; null si nunca). */
export interface EstadoSincronizacionVisibleDto {
  id: IdSincronizacion;
  nombre: string;
  ultimoIntento: string | null;
  ultimoExito: string | null;
  error: string | null;
}
