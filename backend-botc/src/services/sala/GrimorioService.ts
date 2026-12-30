import type { CausaMuerte } from '../../models/partida/diario';
import type { Alineamiento } from '../../models/partida/alineamiento';
import type { Participante } from '../../models/sala/Participantes';
import type { SalaDeJuego } from '../../models/SalaDeJuego';
import type { SalaDeUsos } from './SalaCompartida';
import { UsosSala, type ResultadoUso } from './UsosSala';
import { USOS_GRIMORIO, type UsoGrimorio, PERMISOS } from '../../models/sala/usos/grimorio';
import type { BorradorFichaDto } from '../../dto/sala/BorradorFichaDto';

/**
 * Los casos de uso del grimorio del narrador: las fichas (personaje, alineamiento,
 * vida, voto), los recordatorios, las notas y enviarlo a un jugador. Las reglas
 * están en models/partida/Grimorio (y en la partida, enviarlo). Si cambia, avisa
 * para que la sala se mande a todos.
 */
export class GrimorioService {
  private readonly usos: UsosSala<UsoGrimorio>;

  private readonly juego: SalaDeJuego;

  /** Con la sala de juego que comparte con los demás servicios de su sala. */
  constructor(sala: SalaDeUsos) {
    this.juego = sala.juego;
    this.usos = new UsosSala(sala.juego, PERMISOS, sala.alCambiar);
  }

  /** El participante de una sesión (su id), o null si ya no está en la sala. */
  quienEs(clave: string): string | null {
    return this.usos.quienEs(clave);
  }

  /** Lo que puede hacer ahora con el grimorio (para que el cliente pinte sus botones). */
  permitidas(yo: Participante): string[] {
    return this.usos.permitidos(yo, USOS_GRIMORIO);
  }

  /** Pone un personaje del guion en la ficha de un asiento, o se lo quita (null). */
  personaje(yoId: string, jugadorId: string, personajeId: string | null): ResultadoUso {
    return this.usos.hacer(yoId, 'grimorio:personaje', () => this.grimorio().elegirPersonaje(jugadorId, personajeId));
  }

  /** Con el Gardener: intercambia el personaje y el alineamiento de dos fichas. */
  intercambiar(yoId: string, desde: string, hasta: string): ResultadoUso {
    return this.usos.hacer(yoId, 'grimorio:intercambiar', () => this.grimorio().intercambiarFichas(desde, hasta));
  }

  alineamiento(yoId: string, jugadorId: string, alineamiento: Alineamiento): ResultadoUso {
    return this.usos.hacer(yoId, 'grimorio:alineamiento', () => this.grimorio().elegirAlineamiento(jugadorId, alineamiento));
  }

  /** Mata o revive la ficha de un asiento (de noche, matar deja la muerte pendiente). */
  vida(yoId: string, jugadorId: string, muerto: boolean, causa?: CausaMuerte): ResultadoUso {
    return this.usos.hacer(yoId, 'grimorio:vida', () => this.grimorio().elegirVida(jugadorId, muerto, causa));
  }

  /** Hace efectiva la muerte pendiente de un asiento: ya la ven todos. */
  confirmarMuerte(yoId: string, jugadorId: string): ResultadoUso {
    return this.usos.hacer(yoId, 'grimorio:confirmarMuerte', () => this.grimorio().anunciarMuerte(jugadorId));
  }

  /** Quita o devuelve a mano el voto de un muerto. */
  voto(yoId: string, jugadorId: string, gastado: boolean): ResultadoUso {
    return this.usos.hacer(yoId, 'grimorio:voto', () => this.grimorio().elegirVoto(jugadorId, gastado));
  }

  /** El Barquero: todos los muertos recuperan su voto. */
  barquero(yoId: string): ResultadoUso {
    return this.usos.hacer(yoId, 'grimorio:barquero', () => this.grimorio().barquero());
  }

  /** Pone junto a una ficha uno de los recordatorios de un personaje del guion (cada uno, único). */
  recordatorio(yoId: string, jugadorId: string, personajeId: string, indice: number): ResultadoUso {
    return this.usos.hacer(yoId, 'grimorio:recordatorio', () => this.grimorio().elegirRecordatorio(jugadorId, personajeId, indice));
  }

  /** Pone un recordatorio con texto propio (y, si quiere, un icono del guion). */
  recordatorioTexto(yoId: string, jugadorId: string, texto: string, icono: unknown): ResultadoUso {
    return this.usos.hacer(yoId, 'grimorio:recordatorioTexto', () => this.grimorio().escribirRecordatorio(jugadorId, texto, icono));
  }

  quitarRecordatorio(yoId: string, jugadorId: string, recordatorioId: string): ResultadoUso {
    return this.usos.hacer(yoId, 'grimorio:quitarRecordatorio', () => {
      this.grimorio().quitarRecordatorio(jugadorId, recordatorioId);
      return null;
    });
  }

  /** Escribe la nota de un asiento (sustituye la que hubiera). */
  nota(yoId: string, jugadorId: string, texto: string): ResultadoUso {
    return this.usos.hacer(yoId, 'grimorio:nota', () => this.grimorio().escribirNota(jugadorId, texto));
  }

  borrarNota(yoId: string, jugadorId: string): ResultadoUso {
    return this.usos.hacer(yoId, 'grimorio:borrarNota', () => {
      this.grimorio().escribirNota(jugadorId, null);
      return null;
    });
  }

  /** Envía un grimorio (el Espía, la Viuda) a quien se sienta en un asiento (ver Partida.enviarGrimorio). */
  enviar(yoId: string, jugadorId: string, fichas: readonly BorradorFichaDto[], faroles: readonly string[]): ResultadoUso {
    return this.usos.hacer(yoId, 'grimorio:enviar', () => this.juego.partida.enviarGrimorio(jugadorId, fichas, faroles));
  }

  private grimorio() {
    return this.juego.partida.grimorio;
  }
}
