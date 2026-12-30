import type { Participante } from '../../models/sala/Participantes';
import type { SalaDeJuego } from '../../models/SalaDeJuego';
import type { SalaDeUsos } from './SalaCompartida';
import { UsosSala, type ResultadoUso } from './UsosSala';
import { USOS_SENALAMIENTO, type UsoSenalamiento, type PeticionSenalamiento, PERMISOS } from '../../models/sala/usos/senalamiento';

/**
 * Los casos de uso de los señalamientos (también el de Lil' Monsta): el narrador
 * los empieza y los quita, y los jugadores que señalan eligen. Las reglas están en
 * la partida (Partida.empezarSenalamiento, senalar) y en models/partida/Senalamientos.
 * Si cambia, avisa para que la sala se mande a todos.
 */
export class SenalamientoService {
  private readonly usos: UsosSala<UsoSenalamiento>;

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

  /** Lo que puede hacer ahora con los señalamientos (para que el cliente pinte sus botones). */
  permitidas(yo: Participante): string[] {
    return this.usos.permitidos(yo, USOS_SENALAMIENTO);
  }

  /** Empieza un señalamiento (sustituye al que hubiera): quiénes señalan, a quiénes, el mensaje y la cuenta atrás. */
  empezar(yoId: string, peticion: PeticionSenalamiento): ResultadoUso {
    return this.usos.hacer(yoId, 'senalamiento:empezar', () => this.juego.partida.empezarSenalamiento(peticion));
  }

  /** Lil' Monsta: los esbirros eligen quién lo cuida. */
  lilmonsta(yoId: string): ResultadoUso {
    return this.usos.hacer(yoId, 'senalamiento:lilmonsta', () => this.juego.partida.empezarLilmonsta());
  }

  /** Quita el señalamiento (en marcha o ya congelado). */
  terminar(yoId: string): ResultadoUso {
    return this.usos.hacer(yoId, 'senalamiento:terminar', () => {
      this.juego.partida.senalamientos.terminar();
      return null;
    });
  }

  /** El jugador de un asiento que señala elige a quién (null: deja de señalar). */
  senalar(yoId: string, jugadorId: string | null): ResultadoUso {
    return this.usos.hacer(yoId, 'senalamiento:senalar', () => this.juego.partida.senalar(yoId, jugadorId));
  }
}
