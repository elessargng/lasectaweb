import type { Azar } from '../partida/azar';
import { Participantes } from './Participantes';
import { Plaza } from './Plaza';
import type { CambioAsientosDto } from '../../dto/sala/CambioAsientosDto';

export { SALA_ASIENTOS, type OyenteQuitar } from './Plaza';

/**
 * La sala: quién está (narradores, jugadores y visitantes, ver Participantes) y la
 * plaza, con los jugadores en sus asientos (ver Plaza). Aquí, lo que toca a las dos
 * cosas: sentarse y levantarse cambia el papel de cada uno.
 */
export class Sala {
  readonly participantes = new Participantes();
  readonly plaza: Plaza;

  constructor(azar: Azar) {
    this.plaza = new Plaza(azar, (participanteId) => this.participantes.buscar(participanteId)?.rol === 'jugador');
  }

  /**
   * Quita el último asiento del círculo, con su jugador; quien lo jugaba vuelve a
   * visitante. Devuelve el id del jugador, o null si ya no se puede quitar ninguno.
   */
  quitarAsiento(): string | null {
    const quitado = this.plaza.sacarUltimo();
    if (quitado?.participanteId) this.participantes.papeles.cambiarRol(quitado.participanteId, 'visitante');
    if (quitado) this.plaza.quitado(quitado);
    return quitado?.id ?? null;
  }

  /** Sienta a alguien en el asiento de un jugador al que no juega nadie (pasa a jugarlo) y pasa a jugador. Devuelve el error, si lo hay. */
  sentar(participanteId: string, jugadorId: string): string | null {
    const jugador = this.plaza.jugador(jugadorId);
    if (!jugador) return 'Ese asiento ya no existe.';
    if (jugador.participanteId) return 'Ese asiento ya está ocupado.';
    jugador.sentar(participanteId);
    this.participantes.papeles.cambiarRol(participanteId, 'jugador');
    return null;
  }

  /** Se levanta de su asiento (su jugador se queda, sin nadie) y vuelve a visitante. */
  levantar(participanteId: string): void {
    this.plaza.levantar(participanteId);
    this.participantes.papeles.cambiarRol(participanteId, 'visitante');
  }

  /** Un narrador levanta a un jugador de su asiento: vuelve a visitante. Devuelve el error, si lo hay. */
  levantarJugador(participanteId: string): string | null {
    const elegido = this.participantes.buscar(participanteId);
    if (!elegido) return 'Esa persona ya no está en la sala.';
    if (elegido.rol !== 'jugador') return `${elegido.nombre} no está en ningún asiento.`;
    this.levantar(elegido.id);
    return null;
  }

  /**
   * Cambia los asientos: añade o quita uno al final del círculo, mezcla a quienes
   * están sentados o mueve a uno a otro asiento (intercambiándolos si está ocupado).
   * Devuelve el error, si lo hay.
   */
  cambiarAsientos({ cambio, desde, hasta }: CambioAsientosDto): string | null {
    const { plaza } = this;
    const hacer: Record<CambioAsientosDto['cambio'], () => string | null> = {
      añadir: () => plaza.anadirAsiento(),
      quitar: () => (this.quitarAsiento() ? null : 'La plaza ya no tiene asientos.'),
      mover: () => (desde && hasta ? plaza.moverOcupante(desde, hasta) : 'Ese asiento ya no existe.'),
      mezclar: () => (plaza.mezclar() > 0 ? null : 'No hay nadie sentado para mezclar.'),
    };
    return hacer[cambio]();
  }
}
