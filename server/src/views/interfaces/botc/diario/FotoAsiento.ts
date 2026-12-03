import type { Alineamiento } from '../../../tipos/botc/Alineamiento';

/** Un asiento de la plaza en un momento de la partida (al anochecer, al amanecer, al terminar). */
export interface FotoAsiento {
  /** Su número en la plaza (1, el de las 12). */
  numero: number;
  /** Quien se sienta (su nombre en la sala), o null si está libre. */
  nombre: string | null;
  /** Su cuenta, si la tiene. */
  userId: string | null;
  /** Quien es de verdad (su «Is The …» o su ficha). */
  personaje: string | null;
  /** La ficha que lleva, si no es quien es de verdad (el Borracho que se cree Lavandera). */
  ficha: string | null;
  alineamiento: Alineamiento | null;
  muerto: boolean;
  /** Su id (no está en las partidas guardadas antes). */
  id?: string;
  /** Si está envenenado o borracho (no está en las partidas guardadas antes). */
  droison?: 'envenenado' | 'borracho' | null;
}
