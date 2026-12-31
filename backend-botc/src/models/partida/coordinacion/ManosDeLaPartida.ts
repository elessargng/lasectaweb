import { voudonVivo } from '../../personajes/voudon';
import { SALA_FORMAS_MANO, type FormaMano } from '../../sala/persona';
import type { Sala } from '../../sala/Sala';
import type { Partida } from '../Partida';

type Piezas = Pick<Partida, 'guion' | 'senales' | 'jugadorDe' | 'nominaciones' | 'reglas' | 'contextoNoche'>;

/** Las manos de la plaza: su forma, quién puede levantarla y quién puede votar con ella. */
export class ManosDeLaPartida {
  constructor(
    private readonly p: Piezas,
    private readonly sala: Sala,
  ) {}

  /**
   * Un jugador o un narrador elige la forma de su mano: una de SALA_FORMAS_MANO o un
   * personaje del guion (su icono). Devuelve el error, si lo hay.
   */
  elegir(participanteId: string, forma: string): string | null {
    if (!SALA_FORMAS_MANO.includes(forma) && !this.p.guion.personaje(forma)) return 'Forma de mano desconocida.';
    this.sala.participantes.manos.elegirForma(participanteId, forma as FormaMano);
    return null;
  }

  /**
   * Un jugador o un narrador levanta (una o, `dos`, las dos: la Banshee) o baja la
   * mano. Mientras se señala no se levanta, ni un jugador sin voto (un muerto que lo
   * ha gastado, o con el Voudon vivo). La del narrador no vota: es para hacerse ver.
   * Devuelve el error, si lo hay.
   */
  levantar(participanteId: string, levantada: boolean, dos = false): string | null {
    const yo = this.sala.participantes.buscar(participanteId);
    if (!yo) return 'No estás en la sala.';
    if (levantada && this.p.senales.manosBloqueadas(yo)) return 'Mientras se señala no se puede levantar la mano.';
    if (levantada && yo.rol === 'jugador' && this.sinVoto(yo.id)) return this.porQueNoVota();
    this.sala.participantes.manos.levantar(yo.id, levantada, levantada && dos);
    return null;
  }

  /**
   * No puede votar: no está sentado, o las reglas dicen que no (ver Reglas.puedeVotar).
   * En la expulsión de un viajero vota cualquiera (los muertos, sin gastar su voto).
   */
  sinVoto(participanteId: string): boolean {
    const jugador = this.p.jugadorDe(participanteId);
    if (!jugador) return true;
    return !this.p.nominaciones.esExpulsion() && !this.p.reglas.voto.puedeVotar(jugador);
  }

  /** Puede votar con las dos manos (dos votos): la Banshee con su habilidad (ver personajes/banshee.ts). */
  votaDoble(participanteId: string): boolean {
    const jugador = this.p.jugadorDe(participanteId);
    return !!jugador && this.p.reglas.voto.votaDoble(jugador);
  }

  /** El Voudon está vivo en la plaza (ver personajes/voudon.ts). */
  voudonVivo(): boolean {
    return voudonVivo(this.p.contextoNoche());
  }

  private porQueNoVota(): string {
    return this.voudonVivo() ? 'Con el Voudon vivo, solo votan él y los muertos.' : 'Ya has gastado tu voto: no puedes levantar la mano.';
  }
}
