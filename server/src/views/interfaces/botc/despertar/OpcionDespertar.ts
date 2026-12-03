import type { EnvioDespertar } from '../../../tipos/botc/despertar/EnvioDespertar';
import type { Registro } from '../../../tipos/botc/despertar/Registro';

/** Una respuesta posible: lo que se manda y, con quien puede registrar como otra cosa, cómo registra cada uno para que salga. */
export interface OpcionDespertar {
  envio: EnvioDespertar;
  registros: { jugador: string; como: Registro }[];
}
