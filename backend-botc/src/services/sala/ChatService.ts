import { randomUUID } from 'crypto';
import type { Participante } from '../../models/sala/Participantes';
import { MensajesSalaModel } from '../../models/sala/MensajesSalaModel';
import { CANAL_GENERAL, CANAL_VISITANTES, canalPrivado, LARGO_MAXIMO_MENSAJE } from '../../models/canalesChat';
import { porQueNoPuedeEscribir, puedeEscribirA, puedeLeer, susurroEntre } from '../../models/sala/reglasChat';
import type { MensajeChat, Susurro } from '../../models/chat';
import type { SalaDeJuego } from '../../models/SalaDeJuego';
import type { Sala } from '../../models/sala/Sala';
import type { DifusionSala } from './DifusionSala';
import type { SalaCompartida } from './SalaCompartida';
import type { ResultadoUso } from './UsosSala';
import { mensajeChatDto, susurroDto } from './VistaChat';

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

/** El texto sin espacios de más: ni vacío ni demasiado largo. */
function textoLimpio(texto: string): string {
  const limpio = texto.trim();
  if (!limpio) throw new ChatError('El mensaje está vacío.');
  if (limpio.length > LARGO_MAXIMO_MENSAJE) throw new ChatError(`El mensaje es demasiado largo (máximo ${LARGO_MAXIMO_MENSAJE}).`);
  return limpio;
}

/**
 * Los mensajes de la sala: comprueba con sus reglas (models/sala/reglasChat)
 * quién puede leer y escribir, y los guarda en MensajesSalaModel.
 */
export class ChatService {
  private readonly juego: SalaDeJuego;
  private readonly sala: Sala;
  private readonly mensajes: MensajesSalaModel;

  private readonly difusion: DifusionSala;

  /** Con la sala de juego que comparte con los demás servicios de su sala. */
  constructor(
    sala: Pick<SalaCompartida, 'juego' | 'deps' | 'difusion'>,
    private readonly ahora: () => number = () => Date.now(),
  ) {
    this.juego = sala.juego;
    this.sala = sala.juego.sala;
    this.difusion = sala.difusion;
    this.mensajes = new MensajesSalaModel(sala.deps.mensajes);
  }

  /** El participante de una sesión (su id), o null si ya no está en la sala. */
  quienEs(clave: string): string | null {
    return this.sala.participantes.participanteDe(clave)?.id ?? null;
  }

  /** Manda un mensaje y lo reparte: a quien puede leerlo; si es un susurro entre jugadores, las ondas a todos. */
  enviarYRepartir(autorId: string, para: string, texto: string): ResultadoUso {
    try {
      this.repartir(this.enviar(autorId, para, texto));
      return { ok: true };
    } catch (e) {
      return { ok: false, error: e instanceof ChatError ? e.message : 'No se ha podido mandar el mensaje.' };
    }
  }

  private repartir({ mensaje, lectores, susurro }: EnvioMensaje): void {
    const conexiones = this.sala.participantes.conexiones().filter(({ id }) => lectores.includes(id));
    this.difusion.canal.mensaje(mensajeChatDto(mensaje), conexiones.map((c) => c.socketId));
    if (susurro) this.difusion.canal.susurro(susurroDto(susurro));
  }

  /** Le manda a esa conexión los mensajes que puede leer (cambian con su papel). */
  mandarHistorial(clave: string, conexion: string): void {
    const yo = this.sala.participantes.participanteDe(clave);
    if (yo) this.difusion.canal.historial(conexion, this.historial(yo).map(mensajeChatDto));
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
    const limpio = textoLimpio(texto);
    const otro = this.destinatario(yo, para);
    const mensaje: MensajeChat = { id: randomUUID(), canal: otro ? canalPrivado(yo.id, otro.id) : para, autor: yo.id, autorNombre: yo.nombre, texto: limpio, hora: this.ahora() };
    this.mensajes.guardar(mensaje);
    const lectores = this.sala.participantes.participantes().filter((p) => this.puedeLeer(p, mensaje.canal)).map((p) => p.id);
    return { mensaje, lectores, susurro: otro ? susurroEntre(this.juego, yo, otro, limpio) : null };
  }

  /** A quién se escribe en privado (lo leen los dos y, si son jugadores, los narradores), o undefined si es a un canal de todos. */
  private destinatario(yo: Participante, para: string): Participante | undefined {
    if (para === CANAL_GENERAL || para === CANAL_VISITANTES) {
      if (!this.puedeLeer(yo, para)) throw new ChatError('No puedes escribir en ese chat.');
      return undefined;
    }
    const otro = this.sala.participantes.buscar(para);
    if (!otro) throw new ChatError('Esa persona ya no está en la sala.');
    if (!this.puedeEscribirA(yo, otro)) throw new ChatError(porQueNoPuedeEscribir(this.juego, yo, otro));
    return otro;
  }
}
