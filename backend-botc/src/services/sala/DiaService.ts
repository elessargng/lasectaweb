import type { Participante } from '../../models/sala/Participantes';
import type { SalaDeJuego } from '../../models/SalaDeJuego';
import type { SalaDeUsos } from './SalaCompartida';
import { UsosSala, type ResultadoUso } from './UsosSala';
import { USOS_DIA, type UsoDia, ejecutarEnLaPartida, nominarEnLaPartida, PERMISOS } from '../../models/sala/usos/dia';

/**
 * Los casos de uso del día: las nominaciones, la votación, la calavera y la
 * ejecución. Las reglas están en la partida (Partida.nominar, marcar, ejecutarConCalavera…)
 * y en models/partida/Nominaciones. Si cambia, avisa para que la sala se mande a todos.
 */
export class DiaService {
  private readonly usos: UsosSala<UsoDia>;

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

  /** Lo que puede hacer ahora de día (para que el cliente pinte sus botones). */
  permitidas(yo: Participante): string[] {
    return this.usos.permitidos(yo, USOS_DIA);
  }

  /** En la nominación, da la palabra a un participante (los demás jugadores callan) o, con null, a todos. */
  darPalabra(yoId: string, participanteId: string | null): ResultadoUso {
    return this.usos.hacer(yoId, 'dia:darPalabra', () => this.juego.partida.darPalabra(participanteId));
  }

  /**
   * La ficha de un asiento nomina a la de otro (o a sí misma). `comoAldeano`: si quien
   * nomina registra como aldeano (el Espía que nomina a la Virgen). Contesta (valor):
   * «comoAldeano» si hace falta saberlo y no viene (no se nomina: hay que volver a
   * pedirlo con la respuesta); con la Virgen, «ejecutado» o, si la partida parece acabada, su final (ver valorFinal).
   */
  nominar(yoId: string, desde: string, hasta: string, comoAldeano?: boolean): ResultadoUso {
    return this.usos.hacer(yoId, 'dia:nominar', () => nominarEnLaPartida(this.juego.partida, [desde, hasta], comoAldeano));
  }

  cerrarNominacion(yoId: string): ResultadoUso {
    return this.usos.hacer(yoId, 'dia:cerrarNominacion', () => {
      this.juego.partida.nominaciones.cerrarNominacion();
      return null;
    });
  }

  /** Los votos que hacen falta en la nominación abierta (null: los de por defecto). */
  votosNecesarios(yoId: string, votos: number | null): ResultadoUso {
    return this.usos.hacer(yoId, 'dia:votosNecesarios', () => this.juego.partida.nominaciones.elegirVotosNecesarios(votos));
  }

  /** Arranca la cuenta atrás de la nominación abierta; al acabar, empieza la votación. */
  cuentaAtras(yoId: string): ResultadoUso {
    return this.usos.hacer(yoId, 'dia:cuentaAtras', () => {
      this.juego.partida.nominaciones.iniciarCuentaAtras(Date.now());
      return null;
    });
  }

  /** Para la cuenta atrás o la votación en marcha y deja la nominación como recién abierta. */
  reiniciarVotacion(yoId: string): ResultadoUso {
    return this.usos.hacer(yoId, 'dia:reiniciarVotacion', () => {
      this.juego.partida.nominaciones.reiniciarVotacion();
      return null;
    });
  }

  /** Pone o quita la calavera a la ficha de un asiento; desde la nominación, además la cierra. */
  marcar(yoId: string, jugadorId: string, marcado: boolean, cerrarNominacion: boolean): ResultadoUso {
    return this.usos.hacer(yoId, 'dia:marcar', () => this.juego.partida.marcar(jugadorId, marcado, cerrarNominacion));
  }

  /** Quita la calavera a quien la lleve y cierra la nominación. */
  desmarcar(yoId: string): ResultadoUso {
    return this.usos.hacer(yoId, 'dia:desmarcar', () => {
      this.juego.partida.desmarcar();
      return null;
    });
  }

  /**
   * Ejecuta al que lleva la calavera (ver Partida.ejecutar). Si la partida parece
   * acabada, no anochece: contesta su final (ver valorFinal; el narrador elige entre
   * la noche y revelar el grimorio).
   */
  ejecutar(yoId: string, jugadorId: string): ResultadoUso {
    return this.usos.hacer(yoId, 'dia:ejecutar', () => ejecutarEnLaPartida(this.juego.partida, jugadorId));
  }
}
