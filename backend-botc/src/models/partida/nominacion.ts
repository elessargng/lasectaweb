import type { Participante } from '../sala/Participantes';
import type { Diario } from './eventos';
import type { Jugador } from './Jugador';

/**
 * La cuenta atrás de las nominaciones: siempre de 3 a 0, un segundo cada número
 * (4 s, lo que dura su sonido en el cliente).
 */
export const SALA_CUENTA_ATRAS_MS = 4000;

/**
 * La votación de una nominación: la aguja del nominado recorre las fichas en el
 * sentido de las agujas del reloj, del jugador siguiente al nominado hasta él.
 */
export interface Votacion {
  /** Los jugadores en el orden en que vota cada uno (el último, el nominado). */
  orden: string[];
  /** Cuántas fichas ha recorrido ya la aguja. */
  paso: number;
  /** Por jugador ya recorrido: los votos acumulados si votó, o null si no. */
  resultados: Record<string, number | null>;
  votos: number;
  terminada: boolean;
  /** Lo que valió el voto de cada jugador que votó, si no fue 1 (Banshee, Burócrata, Ladrón). */
  valores?: Record<string, number>;
}

/** Una nominación en curso: de qué jugador a qué jugador, su cuenta atrás y su votación. */
export interface Nominacion {
  desde: string;
  hasta: string;
  /** Cuándo acaba la cuenta atrás (ms), o null si no ha empezado. */
  cuentaAtrasFin: number | null;
  votacion: Votacion | null;
  /** El nominado es un viajero: es una expulsión (ver NominacionDto). */
  expulsion: boolean;
  /** Votos que hacen falta: los que ha elegido el narrador o, si no, los de por defecto. */
  votosNecesarios: number;
  votosNecesariosPorDefecto: number;
  /** Votación secreta (el Organ Grinder): quien no ve el grimorio no ve los votos. */
  privada: boolean;
}

/** La nominación tal como se guarda: los votos que hacen falta se calculan al pedirla. */
export type NominacionInterna = Omit<Nominacion, 'votosNecesarios' | 'votosNecesariosPorDefecto' | 'privada'> & {
  /** Quien tiene la palabra (los demás jugadores callan), o null: hablan todos. */
  palabra: string | null;
  /** Los votos que ha fijado el narrador; null: los de por defecto. */
  votosElegidos: number | null;
  /** Los asientos de muertos que ya no tenían voto al empezar la votación (para la votación secreta). */
  gastadosAlVotar?: string[];
  /**
   * Los votos que hacían falta por defecto cuando terminó su votación: se siguen
   * enseñando hasta la siguiente nominación (el récord del día que deja esta
   * votación, la que más tuvo, solo cuenta para las siguientes).
   */
  porDefectoAlTerminar?: number;
};

/**
 * Lo que la votación necesita saber de la sala. Las reglas de los personajes que
 * cambian quién vota y cuánto vale su voto (Voudon, Banshee, Burócrata, Ladrón,
 * Organ Grinder) vienen de fuera: no son cosa de la votación.
 */
export interface EntornoVotacion {
  /** Los jugadores de la plaza, en orden. */
  plaza(): readonly Jugador[];
  buscar(participanteId: string): Participante | undefined;
  /** Baja todas las manos levantadas. */
  bajarManos(): void;
  /** En el asiento hay un viajero: nominarlo es pedir su expulsión. */
  llevaViajero(jugador: Jugador): boolean;
  /** Lo que tarda la aguja en pasar de una ficha a la siguiente. */
  segundosPorFicha(): number;
  /** No puede votar (muerto sin voto; con el Voudon vivo, los vivos que no son él). */
  sinVoto(participanteId: string): boolean;
  /** Gasta (o devuelve) el voto de la ficha muerta de un asiento. */
  cambiarVoto(jugadorId: string, gastado: boolean): void;
  /** Un muerto que vota desde este asiento no gasta su voto (la Banshee con su habilidad, el Voudon vivo). */
  votaSinGastar(jugador: Jugador): boolean;
  /** Los votos que hacen falta con tantas fichas vivas (la mitad o, con el Voudon vivo, 1). */
  mayoria(vivos: number): number;
  /** Lo que vale el voto de quien se sienta en un asiento (1, o lo que digan sus recordatorios). */
  valorDelVoto(jugador: Jugador, ocupante: Participante): number;
  /** La votación es secreta (Organ Grinder). */
  secreta(): boolean;
  /** Donde se apunta cada nominación, cada voto y cada votación (el registro de la partida). */
  diario: Diario;
  /** Sale la expulsión de un viajero: muere al momento. */
  alExpulsar(jugadorId: string): void;
  /** La votación avanza sola (con el tiempo): cada paso, por la historia de la partida (ver Historia). */
  sola(uso: string, hacer: () => void): void;
  /** La votación ha avanzado sola (con el tiempo): hay que mandar el estado a todos. */
  alCambiarSola(): void;
}

/** Las nominaciones en un momento (ver Nominaciones.instantanea). */
export interface InstantaneaNominaciones {
  enCurso: NominacionInterna | null;
  maximoDelDia: number | null;
}
