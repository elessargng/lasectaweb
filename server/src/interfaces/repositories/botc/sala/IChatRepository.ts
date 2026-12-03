import type { MensajeChat } from '../../../../models/botc/chat';

/**
 * Dónde se guardan los mensajes de la sala: en memoria (como el resto de la sala)
 * o en otro sitio.
 */
export interface IChatRepository {
  guardar(mensaje: MensajeChat): void;
  /** Los mensajes de los canales que cumplan `incluir`, del más antiguo al más reciente. */
  deCanales(incluir: (canal: string) => boolean): MensajeChat[];
}
