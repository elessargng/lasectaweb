import type { Alineamiento } from '../../../models/botc/partida/alineamiento';
import type { Participante } from '../../../models/botc/sala/Participantes';
import type { SalaDeJuego } from '../../../models/botc/SalaDeJuego';
import { UsosSala, type ResultadoUso } from './UsosSala';
import { USOS_REVELACION, type UsoRevelacion, PERMISOS } from '../../../models/botc/sala/usos/revelacion';

/**
 * Los casos de uso del final de la partida: el narrador revela el grimorio (quién
 * gana y lo que ha pasado) y va dando la vuelta a las fichas. Las reglas están en
 * la partida (Partida.revelarGrimorio) y en models/botc/partida/Revelacion. Si cambia,
 * avisa para que la sala se mande a todos.
 */
export class RevelacionService {
  private readonly usos: UsosSala<UsoRevelacion>;

  constructor(
    private readonly juego: SalaDeJuego,
    /** La sala ha cambiado: se manda a todos. */
    alCambiar: () => void,
  ) {
    this.usos = new UsosSala(juego, PERMISOS, alCambiar);
  }

  /** El participante de una sesión (su id), o null si ya no está en la sala. */
  quienEs(clave: string): string | null {
    return this.usos.quienEs(clave);
  }

  /** Lo que puede hacer ahora al revelar el grimorio (para que el cliente pinte sus botones). */
  permitidas(yo: Participante): string[] {
    return this.usos.permitidos(yo, USOS_REVELACION);
  }

  /**
   * Revela el grimorio (final de la partida): ha ganado ese bando y todas las fichas
   * se dan la vuelta. `causas`: lo que ha pasado (CAUSAS_FIN_PARTIDA); `esbirros`, de
   * las de esbirro, qué asiento fue.
   */
  empezar(yoId: string, ganador: Alineamiento, causas: readonly string[], esbirros: Readonly<Record<string, string>>): ResultadoUso {
    return this.usos.hacer(yoId, 'revelacion:empezar', () => this.juego.partida.revelarGrimorio(ganador, causas, esbirros));
  }

  /** Revela la ficha de un asiento, para todos. */
  revelarFicha(yoId: string, jugadorId: string): ResultadoUso {
    return this.usos.hacer(yoId, 'revelacion:revelarFicha', () => this.juego.partida.revelacion.revelarFicha(jugadorId));
  }

  /** Termina la revelación: revela de una vez las fichas que quedan. */
  terminar(yoId: string): ResultadoUso {
    return this.usos.hacer(yoId, 'revelacion:terminar', () => {
      this.juego.partida.revelacion.revelarTodas();
      return null;
    });
  }
}
