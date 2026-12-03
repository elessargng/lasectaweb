import type { AsientoPartida } from '../../../models/botc/partida/proyecciones/resumenPartida';

/** Un asiento de la mesa en el historial; si quien se sentaba no se puede ver, va vacío y oculto. */
export interface AsientoHistorialDto extends AsientoPartida {
  oculto?: boolean;
}
