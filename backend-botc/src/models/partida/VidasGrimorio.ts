import type { CalaveraGrimorio } from './CalaveraGrimorio';
import type { CausaMuerte } from './diario';
import { jugadorDe, SIN_ASIENTO, type EntornoGrimorio } from './entornoGrimorio';
import type { Jugador } from './Jugador';
import { RECORDATORIO_TEXTO } from './recordatorio';

/**
 * Al anunciar una muerte de noche, o al quitarle la marca, el «Dead» con el que la marcó
 * quien lo mató (el demonio, el Asesino…) ya no hace falta: se quita (no los de texto propio).
 */
function quitarMarcaDeMuerte(jugador: Jugador): void {
  jugador.recordatorios = jugador.recordatorios.filter((r) => r.personaje === RECORDATORIO_TEXTO || !/^dead$/i.test(r.texto.trim()));
}

/** Quién vive y quién muere, y el voto de los muertos. Lo que hace el narrador a mano (elegir…, anunciarMuerte, barquero) devuelve su error. */
export class VidasGrimorio {
  constructor(
    private readonly entorno: EntornoGrimorio,
    private readonly calavera: CalaveraGrimorio,
  ) {}

  /** Mata o revive la ficha de un asiento (ver cambiarVida). Devuelve el error, si lo hay. */
  elegirVida(jugadorId: string, muerto: boolean, causa?: CausaMuerte): string | null {
    if (!jugadorDe(this.entorno, jugadorId)) return SIN_ASIENTO;
    this.cambiarVida(jugadorId, muerto, causa);
    return null;
  }

  /** Anuncia la muerte pendiente de un asiento (ver confirmarMuerte). Devuelve el error, si lo hay. */
  anunciarMuerte(jugadorId: string): string | null {
    if (!jugadorDe(this.entorno, jugadorId)) return SIN_ASIENTO;
    return this.confirmarMuerte(jugadorId) ? null : 'Esa ficha no tiene una muerte por anunciar.';
  }

  /** Quita o devuelve a mano el voto de un muerto (ver cambiarVoto). Devuelve el error, si lo hay. */
  elegirVoto(jugadorId: string, gastado: boolean): string | null {
    if (!jugadorDe(this.entorno, jugadorId)) return SIN_ASIENTO;
    return this.cambiarVoto(jugadorId, gastado) ? null : 'Solo los muertos tienen un voto que quitar o devolver.';
  }

  /** El Barquero: los muertos recuperan su voto (ver devolverVotos); si nadie lo había gastado, el error. */
  barquero(): string | null {
    return this.devolverVotos() > 0 ? null : 'Ningún muerto ha gastado su voto.';
  }

  /**
   * Mata o revive al jugador de un asiento; al morir pierde la calavera. De noche,
   * la muerte queda pendiente (solo la ven quienes ven el grimorio) hasta que el
   * narrador la hace efectiva (confirmarMuerte). Revivir quita también la pendiente.
   */
  cambiarVida(jugadorId: string, muerto: boolean, causa: CausaMuerte = 'narrador'): void {
    const jugador = jugadorDe(this.entorno, jugadorId);
    if (!jugador) return;
    this.apuntarVida(jugador, muerto, causa);
    if (muerto) this.matar(jugador);
    else this.revivir(jugador);
  }

  /** Revive; si la muerte estaba solo marcada (pendiente), se va con ella el «Dead» de quien lo mató. */
  private revivir(jugador: Jugador): void {
    if (jugador.muertePendiente) quitarMarcaDeMuerte(jugador);
    jugador.revivir();
  }

  /** Para el diario, muere cuando se le pone la muerte (de noche, aunque se anuncie después). */
  private apuntarVida(jugador: Jugador, muerto: boolean, causa: CausaMuerte): void {
    if ((jugador.muerto || jugador.muertePendiente) === muerto) return;
    const asiento = this.entorno.asientoDiario(jugador.id);
    this.entorno.anotar(muerto ? { tipo: 'muere', asiento, causa } : { tipo: 'revive', asiento });
  }

  private matar(jugador: Jugador): void {
    const estabaPendiente = jugador.muertePendiente;
    if (!jugador.morir(this.entorno.noche())) return;
    if (estabaPendiente) quitarMarcaDeMuerte(jugador);
    this.calavera.quitarA(jugador);
  }

  /**
   * Hace efectiva una muerte pendiente (el narrador la anuncia): ya la ven todos, y
   * se le quita el «Dead» de quien lo mató (ya no hace falta).
   */
  confirmarMuerte(jugadorId: string): boolean {
    const jugador = jugadorDe(this.entorno, jugadorId);
    if (!jugador?.confirmarMuerte()) return false;
    this.entorno.anotar({ tipo: 'anunciaMuerte', asiento: this.entorno.asientoDiario(jugadorId) });
    quitarMarcaDeMuerte(jugador);
    this.calavera.quitarA(jugador);
    return true;
  }

  /** Quita o devuelve el voto al jugador muerto de un asiento. Devuelve false si no está muerto. */
  cambiarVoto(jugadorId: string, gastado: boolean): boolean {
    const jugador = jugadorDe(this.entorno, jugadorId);
    if (!jugador?.muerto) return false;
    if (jugador.votoGastado !== gastado) this.entorno.anotar({ tipo: 'votoMuerto', asiento: this.entorno.asientoDiario(jugadorId), gastado });
    return jugador.cambiarVoto(gastado);
  }

  /** El Barquero: todos los muertos recuperan su voto. Devuelve cuántos lo recuperan. */
  devolverVotos(): number {
    const sinVoto = this.entorno.jugadores().filter((j) => j.muerto && j.votoGastado);
    for (const jugador of sinVoto) this.cambiarVoto(jugador.id, false);
    return sinVoto.length;
  }
}
