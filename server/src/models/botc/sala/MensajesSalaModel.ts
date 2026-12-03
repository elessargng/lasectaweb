import type { IChatRepository } from '../../../interfaces/repositories/botc/sala/IChatRepository';
import type { MensajeChat } from '../chat';

/** Los mensajes de texto de la sala, guardados por canal (quién lee cada canal, en ChatService). */
export class MensajesSalaModel {
  constructor(private readonly mensajes: IChatRepository) {}

  guardar(mensaje: MensajeChat): void {
    this.mensajes.guardar(mensaje);
  }

  /** Los de los canales que cumplan `incluir`, del más antiguo al más reciente. */
  deCanales(incluir: (canal: string) => boolean): MensajeChat[] {
    return this.mensajes.deCanales(incluir);
  }
}
