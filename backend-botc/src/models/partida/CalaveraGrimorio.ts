import { jugadorDe, type EntornoGrimorio } from './entornoGrimorio';
import type { Jugador } from './Jugador';

/** Quién lleva la calavera y con cuántos votos se le puso. */
export interface Calavera {
  jugadorId: string;
  votos: number | null;
}

/** La calavera: la lleva el que va a ser ejecutado, y solo uno en la plaza. */
export class CalaveraGrimorio {
  private conCalavera: Calavera | null = null;

  constructor(private readonly entorno: EntornoGrimorio) {}

  /** Pone o quita la calavera al jugador de un asiento. Solo puede llevarla uno: ponérsela se la quita a los demás. */
  marcar(jugadorId: string, marcado: boolean, votos: number | null = null): void {
    if (marcado) this.desmarcar();
    const jugador = jugadorDe(this.entorno, jugadorId);
    if (!jugador) return;
    if (marcado) this.conCalavera = { jugadorId: jugador.id, votos };
    else this.quitarA(jugador);
  }

  /** Si la lleva ese jugador, se le quita. */
  quitarA(jugador: Pick<Jugador, 'id'>): void {
    if (this.conCalavera?.jugadorId === jugador.id) this.conCalavera = null;
  }

  /** Quita la calavera a quien la lleve. */
  desmarcar(): void {
    this.conCalavera = null;
  }

  /** Quién lleva la calavera (el id de su jugador) y con cuántos votos se le puso, o null. */
  calavera(): Calavera | null {
    return this.conCalavera && { ...this.conCalavera };
  }

  /** Si alguien lleva la calavera. */
  hayMarca(): boolean {
    return this.conCalavera !== null;
  }

  /** Pasa a llevarla ese (null: nadie). */
  cargar(calavera: Calavera | null): void {
    this.conCalavera = calavera && { ...calavera };
  }
}
