import { barajar, type Azar } from '../partida/azar';
import { Jugador } from '../partida/Jugador';

/** Asientos de la plaza: con cuántos empieza la sala y cuántos puede tener. */
export const SALA_ASIENTOS = { inicial: 7, min: 0, max: 20 };

/** Qué jugador se ha quitado de la plaza (al quitar su asiento). */
export type OyenteQuitar = (jugador: Jugador) => void;

/** Si esos dos van seguidos en el círculo (el último y el primero también). */
function seguidos(circulo: string[], uno: string, otro: string): boolean {
  const n = circulo.length;
  const i = circulo.indexOf(uno);
  return i >= 0 && n >= 2 && [circulo[(i + 1) % n], circulo[(i - 1 + n) % n]].includes(otro);
}

/**
 * La plaza de la sala: los jugadores en orden. Un asiento no es nada más que una
 * posición (el asiento N es el jugador N-1). En un asiento libre hay un jugador al
 * que no juega nadie (ver Jugador). Al cambiar de silla, el jugador se mueve con
 * todo lo suyo: lo que se guarda por su id va con él.
 */
export class Plaza {
  private readonly sillas: Jugador[] = Array.from({ length: SALA_ASIENTOS.inicial }, () => new Jugador());
  private readonly oyentesQuitar: OyenteQuitar[] = [];

  constructor(
    private readonly azar: Azar,
    /** Si ese participante sigue en la sala y es jugador. */
    private readonly juega: (participanteId: string) => boolean,
  ) {}

  /**
   * Los jugadores de la plaza, en orden: el primero a las 12 y siguiendo las agujas
   * del reloj. Un jugador solo lo juega alguien que sigue en la sala y es jugador:
   * se queda sin nadie cuando sale, se le acaba la espera de reconexión o cambia de papel.
   */
  jugadores(): Jugador[] {
    for (const jugador of this.sillas) if (jugador.participanteId && !this.juega(jugador.participanteId)) jugador.levantar();
    return this.sillas;
  }

  jugador(id: string): Jugador | null {
    return this.jugadores().find((j) => j.id === id) ?? null;
  }

  /** El jugador al que juega un participante, o null (no está sentado). */
  jugadorDe(participanteId: string): Jugador | null {
    return this.jugadores().find((j) => j.participanteId === participanteId) ?? null;
  }

  /** Si dos participantes son vecinos en la plaza: el asiento ocupado más cercano a cada lado (los libres se saltan). */
  sonVecinos(unoId: string, otroId: string): boolean {
    return seguidos(this.jugadores().flatMap((j) => j.participanteId ?? []), unoId, otroId);
  }

  /** Añade un asiento al final del círculo, con un jugador al que no juega nadie (hasta el máximo). Devuelve el error, si lo hay. */
  anadirAsiento(): string | null {
    if (this.sillas.length >= SALA_ASIENTOS.max) return `La plaza ya tiene el máximo de ${SALA_ASIENTOS.max} asientos.`;
    this.sillas.push(new Jugador());
    return null;
  }

  /** Saca el último asiento del círculo, con su jugador: el jugador, o null si ya no se puede quitar ninguno. Luego se avisa (ver quitado). */
  sacarUltimo(): Jugador | null {
    return this.sillas.length > SALA_ASIENTOS.min ? (this.sillas.pop() ?? null) : null;
  }

  /** Avisa a quien se apuntó de que ese jugador ya no está en la plaza. */
  quitado(jugador: Jugador): void {
    for (const oyente of this.oyentesQuitar) oyente(jugador);
  }

  /** Se apunta a los asientos que se quitan (ver OyenteQuitar). */
  alQuitar(oyente: OyenteQuitar): void {
    this.oyentesQuitar.push(oyente);
  }

  /** Quien juega se levanta: su jugador se queda, sin nadie. */
  levantar(participanteId: string): void {
    for (const jugador of this.sillas) if (jugador.participanteId === participanteId) jugador.levantar();
  }

  /**
   * Pasa al jugador `desde` (al que juega alguien) al asiento del jugador `hasta`, y
   * a este al suyo: se cambian de silla. Devuelve el error, si lo hay.
   */
  moverOcupante(desde: string, hasta: string): string | null {
    const plaza = this.jugadores();
    const i = plaza.findIndex((j) => j.id === desde);
    const k = plaza.findIndex((j) => j.id === hasta);
    if (i < 0 || k < 0) return 'Ese asiento ya no existe.';
    if (!plaza[i].participanteId) return 'Ya no hay nadie en ese asiento.';
    [plaza[i], plaza[k]] = [plaza[k], plaza[i]];
    return null;
  }

  /**
   * Reparte al azar a los jugadores entre los asientos (también a los que no juega
   * nadie). Devuelve cuántos había sentados.
   */
  mezclar(): number {
    const barajados = barajar(this.jugadores(), this.azar);
    this.sillas.splice(0, this.sillas.length, ...barajados);
    return barajados.filter((j) => j.participanteId).length;
  }

  /** Los asientos, en orden, con quién se sienta en cada uno (para guardar la sala y recuperarla tras un reinicio). */
  asientos(): { id: string; participanteId: string | null }[] {
    return this.jugadores().map((j) => ({ id: j.id, participanteId: j.participanteId }));
  }

  /** Rehace la plaza con esos asientos (sus ids, en orden), libres: al recuperar la sala tras un reinicio. */
  rehacerPlaza(ids: readonly string[]): void {
    this.sillas.splice(0, this.sillas.length, ...ids.map((id) => new Jugador(id)));
  }
}
