import { randomUUID } from 'crypto';
import type { Participante } from '../../../models/botc/sala/Participantes';
import type { IChatRepository } from '../../../interfaces/repositories/botc/sala/IChatRepository';
import { MensajesSalaModel } from '../../../models/botc/sala/MensajesSalaModel';
import { CANAL_GENERAL, CANAL_VISITANTES, canalPrivado, LARGO_MAXIMO_MENSAJE } from '../../../models/botc/canalesChat';
import { porQueNoPuedeEscribir, puedeEscribirA, puedeLeer, susurroEntre } from '../../../models/botc/sala/reglasChat';
import type { MensajeChat, Susurro } from '../../../models/botc/chat';
import type { SalaDeJuego } from '../../../models/botc/SalaDeJuego';
import type { Sala } from '../../../models/botc/sala/Sala';

/** Un mensaje que no se puede mandar (el mensaje de error es para quien escribe). */
export class ChatError extends Error {
  constructor(mensaje: string) {
    super(mensaje);
    this.name = 'ChatError';
  }
}

/** Lo que pasa al mandar un mensaje: el mensaje, a quién le llega y, si es un susurro, las ondas. */
export interface EnvioMensaje {
  mensaje: MensajeChat;
  /** ids de los participantes que pueden leerlo (incluido quien lo escribe). */
  lectores: string[];
  susurro: Susurro | null;
}

/**
 * Los mensajes de la sala: comprueba con sus reglas (models/botc/sala/reglasChat)
 * quién puede leer y escribir, y los guarda en MensajesSalaModel.
 */
export class ChatService {
  private readonly juego: SalaDeJuego;
  private readonly sala: Sala;
  private readonly mensajes: MensajesSalaModel;

  constructor(
    repositorio: IChatRepository,
    juego: SalaDeJuego,
    private readonly ahora: () => number = () => Date.now(),
  ) {
    this.juego = juego;
    this.sala = juego.sala;
    this.mensajes = new MensajesSalaModel(repositorio);
  }

  /** Si alguien puede leer (y escribir en) un canal. */
  puedeLeer(yo: Participante, canal: string): boolean {
    return puedeLeer(this.juego, yo, canal);
  }

  /** Si `yo` puede escribir en privado a `otro`. */
  puedeEscribirA(yo: Participante, otro: Participante): boolean {
    return puedeEscribirA(this.juego, yo, otro);
  }

  /** Los mensajes que alguien puede leer, del más antiguo al más reciente. */
  historial(yo: Participante): MensajeChat[] {
    return this.mensajes.deCanales((canal) => this.puedeLeer(yo, canal));
  }

  /**
   * Manda un mensaje. `para`: «general», «visitantes» o el id de un participante
   * (en privado). Lanza ChatError si no se puede.
   */
  enviar(yoId: string, para: string, texto: string): EnvioMensaje {
    const yo = this.sala.participantes.buscar(yoId);
    if (!yo) throw new ChatError('Ya no estás en la sala.');
    const limpio = texto.trim();
    if (!limpio) throw new ChatError('El mensaje está vacío.');
    if (limpio.length > LARGO_MAXIMO_MENSAJE) throw new ChatError(`El mensaje es demasiado largo (máximo ${LARGO_MAXIMO_MENSAJE}).`);

    let canal: string;
    let otro: Participante | undefined;
    if (para === CANAL_GENERAL || para === CANAL_VISITANTES) {
      if (!this.puedeLeer(yo, para)) throw new ChatError('No puedes escribir en ese chat.');
      canal = para;
    } else {
      otro = this.sala.participantes.buscar(para);
      if (!otro) throw new ChatError('Esa persona ya no está en la sala.');
      if (!this.puedeEscribirA(yo, otro)) throw new ChatError(porQueNoPuedeEscribir(this.juego, yo, otro));
      canal = canalPrivado(yo.id, otro.id);
    }

    const mensaje: MensajeChat = { id: randomUUID(), canal, autor: yo.id, autorNombre: yo.nombre, texto: limpio, hora: this.ahora() };
    this.mensajes.guardar(mensaje);
    // En privado, los dos y, si son jugadores, los narradores
    const lectores = this.sala.participantes.participantes().filter((p) => this.puedeLeer(p, canal)).map((p) => p.id);
    return { mensaje, lectores, susurro: otro ? susurroEntre(this.juego, yo, otro, limpio) : null };
  }

}
