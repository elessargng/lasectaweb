import type { CausaMuerte } from '../../models/partida/diario';
import type { Alineamiento } from '../../models/partida/alineamiento';
import type { SalaDeJuego } from '../../models/SalaDeJuego';
import type { SalaDeUsos } from './SalaCompartida';
import { UsosSala, type ResultadoUso } from './UsosSala';
import { type UsoGrimorio, PERMISOS } from '../../models/sala/usos/grimorio';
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

  /** Pone un personaje del guion en la ficha de un asiento, o se lo quita (null). */
  personaje(yoId: string, jugadorId: string, personajeId: string | null): ResultadoUso {
    return this.usos.hacer(yoId, 'grimorio:personaje', () => this.grimorio().fichas.elegirPersonaje(jugadorId, personajeId));
  }

  /** Con el Gardener: intercambia el personaje y el alineamiento de dos fichas. */
  intercambiar(yoId: string, desde: string, hasta: string): ResultadoUso {
    return this.usos.hacer(yoId, 'grimorio:intercambiar', () => this.grimorio().fichas.intercambiarFichas(desde, hasta));
  }

  alineamiento(yoId: string, jugadorId: string, alineamiento: Alineamiento): ResultadoUso {
    return this.usos.hacer(yoId, 'grimorio:alineamiento', () => this.grimorio().fichas.elegirAlineamiento(jugadorId, alineamiento));
  }

  /** Mata o revive la ficha de un asiento (de noche, matar deja la muerte pendiente). */
  vida(yoId: string, jugadorId: string, muerto: boolean, causa?: CausaMuerte): ResultadoUso {
    return this.usos.hacer(yoId, 'grimorio:vida', () => this.grimorio().vidas.elegirVida(jugadorId, muerto, causa));
  }

  /** Hace efectiva la muerte pendiente de un asiento: ya la ven todos. */
  confirmarMuerte(yoId: string, jugadorId: string): ResultadoUso {
    return this.usos.hacer(yoId, 'grimorio:confirmarMuerte', () => this.grimorio().vidas.anunciarMuerte(jugadorId));
  }

  /** Quita o devuelve a mano el voto de un muerto. */
  voto(yoId: string, jugadorId: string, gastado: boolean): ResultadoUso {
    return this.usos.hacer(yoId, 'grimorio:voto', () => this.grimorio().vidas.elegirVoto(jugadorId, gastado));
  }

  /** El Barquero: todos los muertos recuperan su voto. */
  barquero(yoId: string): ResultadoUso {
    return this.usos.hacer(yoId, 'grimorio:barquero', () => this.grimorio().vidas.barquero());
  }

  /** Envía un grimorio (el Espía, la Viuda) a quien se sienta en un asiento (ver Partida.enviarGrimorio). */
  enviar(yoId: string, jugadorId: string, fichas: readonly BorradorFichaDto[], faroles: readonly string[]): ResultadoUso {
    return this.usos.hacer(yoId, 'grimorio:enviar', () => this.juego.partida.grimorios.enviar(jugadorId, fichas, faroles));
  }

  private grimorio() {
    return this.juego.partida.grimorio;
  }
}
