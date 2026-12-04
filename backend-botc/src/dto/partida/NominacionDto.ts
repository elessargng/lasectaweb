import type { VotacionDto } from './VotacionDto';

/** Una nominación en curso: de qué asiento a qué asiento (ids de asiento). */
export interface NominacionDto {
  desde: string;
  hasta: string;
  /** Cuándo acaba la cuenta atrás (ms, reloj del servidor), o null si no ha empezado. */
  cuentaAtrasFin: number | null;
  /** La votación, desde que acaba la cuenta atrás. */
  votacion: VotacionDto | null;
  /**
   * El nominado es un viajero: no es una nominación, es una expulsión. Hace falta
   * la mitad de los votos de la plaza (de todos los asientos, vivos o muertos, sin
   * mirar otras votaciones), vota cualquiera sin gastar su voto de muerto, cada mano
   * vale 1 y, si sale, el viajero muere al momento (sin calavera). Nunca es secreta
   * (el Organ Grinder solo esconde las nominaciones).
   */
  expulsion: boolean;
  /** Votos que hacen falta para el nominado: los que ha elegido el narrador o, si no, los de por defecto. */
  votosNecesarios: number;
  /**
   * Los de por defecto: la mitad de las fichas vivas (redondeando hacia arriba)
   * y, si ya ha habido hoy una votación que llegó a los necesarios, al menos uno
   * más que la que más votos tuvo (aunque empatara y nadie lleve la calavera).
   */
  votosNecesariosPorDefecto: number;
  /**
   * Votación secreta (el Organ Grinder vivo y sin su «Drunk»): a quien no ve el
   * grimorio no se le mandan los votos que hacen falta, ni el recuento, ni quién
   * vota (salvo lo suyo), ni las manos de los demás (ver VistaPartida).
   */
  privada: boolean;
}
