import type { Participante } from '../../../models/botc/sala/Participantes';
import type { SalaDeJuego } from '../../../models/botc/SalaDeJuego';
import { UsosSala, type ResultadoUso } from './UsosSala';
import { USOS_FAROLES, type UsoFaroles, sentado, PERMISOS } from '../../../models/botc/sala/usos/faroles';

/**
 * Los casos de uso de los faroles: los que el narrador prepara para el demonio y
 * los que se pone cada jugador. Las reglas están en models/botc/partida/Faroles (y en la
 * partida, copiar los que ha enseñado el narrador). Si cambia, avisa para que la
 * sala se mande a todos.
 */
export class FarolService {
  private readonly usos: UsosSala<UsoFaroles>;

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

  /** Lo que puede hacer ahora con los faroles (para que el cliente pinte sus botones). */
  permitidas(yo: Participante): string[] {
    return this.usos.permitidos(yo, USOS_FAROLES);
  }

  /** El narrador pone un personaje del guion en una casilla de los faroles del demonio (null: la vacía). */
  preparar(yoId: string, posicion: number, personajeId: string | null): ResultadoUso {
    return this.usos.hacer(yoId, 'faroles:preparar', () => this.juego.partida.faroles.ponerFarol(posicion, personajeId));
  }

  /** Un jugador se pone (o se quita) un farol en una de sus casillas, tenga grimorio o no. */
  poner(yoId: string, posicion: number, personajeId: string | null): ResultadoUso {
    return this.usos.hacer(yoId, 'faroles:poner', () =>
      this.enSuAsiento(yoId, (jugadorId) => this.juego.partida.faroles.ponerFarolAsiento(jugadorId, posicion, personajeId)),
    );
  }

  /** Un jugador dice cuál de sus faroles está usando (o ninguno), para que lo sepa el narrador. */
  usar(yoId: string, personajeId: string | null): ResultadoUso {
    return this.usos.hacer(yoId, 'faroles:usar', () =>
      this.enSuAsiento(yoId, (jugadorId) => this.juego.partida.faroles.usarFarol(jugadorId, personajeId)),
    );
  }

  /** El jugador despierto copia en sus faroles los personajes que el narrador le ha enseñado. */
  copiar(yoId: string, personajes: readonly string[]): ResultadoUso {
    return this.usos.hacer(yoId, 'faroles:copiar', () => this.juego.partida.copiarFaroles(yoId, personajes));
  }

  /** Con el asiento en el que se sienta. */
  private enSuAsiento(yoId: string, hacer: (jugadorId: string) => string | null): string | null {
    const jugador = this.juego.partida.jugadorDe(yoId);
    return jugador ? hacer(jugador.id) : 'Ya no estás sentado.';
  }
}
