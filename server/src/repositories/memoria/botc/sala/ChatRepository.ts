import type { MensajeChat } from '../../../../models/botc/chat';
import type { IChatRepository } from '../../../../interfaces/repositories/botc/sala/IChatRepository';

/**
 * Mensajes en memoria, como la sala: se pierden al reiniciar el servidor. Cada
 * canal guarda solo los últimos `maximoPorCanal`.
 */
export class MemoriaChatRepository implements IChatRepository {
  private readonly canales = new Map<string, MensajeChat[]>();

  constructor(private readonly maximoPorCanal = 200) {}

  guardar(mensaje: MensajeChat): void {
    const lista = this.canales.get(mensaje.canal) ?? [];
    lista.push(mensaje);
    if (lista.length > this.maximoPorCanal) lista.splice(0, lista.length - this.maximoPorCanal);
    this.canales.set(mensaje.canal, lista);
  }

  deCanales(incluir: (canal: string) => boolean): MensajeChat[] {
    return [...this.canales.entries()]
      .filter(([canal]) => incluir(canal))
      .flatMap(([, lista]) => lista)
      .sort((a, b) => a.hora - b.hora);
  }
}
