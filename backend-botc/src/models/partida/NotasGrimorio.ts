import { jugadorDe, SIN_ASIENTO, type EntornoGrimorio } from './entornoGrimorio';
import { SALA_NOTA_LARGO_MAX } from './recordatorio';

/** Por qué no vale esa nota (ya limpia), o null. */
function notaNoVale(limpia: string): string | null {
  if (!limpia) return 'La nota está vacía.';
  return limpia.length > SALA_NOTA_LARGO_MAX ? `Una nota puede tener como mucho ${SALA_NOTA_LARGO_MAX} caracteres.` : null;
}

/** Las notas del narrador sobre cada jugador (por su id). */
export class NotasGrimorio {
  private notaDe = new Map<string, string>();

  constructor(private readonly entorno: EntornoGrimorio) {}

  /** La nota del narrador sobre un jugador, o null. */
  de(jugadorId: string): string | null {
    return this.notaDe.get(jugadorId) ?? null;
  }

  /** Todas las notas, por id de jugador (sin nota, no está). */
  todas(): Record<string, string> {
    return Object.fromEntries(this.notaDe);
  }

  /**
   * Escribe la nota del jugador de un asiento (sustituye la que hubiera; se respetan
   * los saltos de línea, sin espacios en los extremos y hasta SALA_NOTA_LARGO_MAX);
   * con null, la borra. Devuelve el error, si lo hay.
   */
  escribir(jugadorId: string, texto: string | null): string | null {
    const jugador = jugadorDe(this.entorno, jugadorId);
    if (!jugador) return SIN_ASIENTO;
    const limpia = texto?.replace(/\r\n?/g, '\n').trim();
    const error = limpia === undefined ? null : notaNoVale(limpia);
    if (limpia === undefined) this.notaDe.delete(jugador.id);
    else if (!error) this.notaDe.set(jugador.id, limpia);
    return error;
  }

  /** La de ese jugador, fuera (se ha quitado su asiento). */
  olvidar(jugadorId: string): void {
    this.notaDe.delete(jugadorId);
  }

  /** Todas, por pares (para guardarlas). */
  pares(): [string, string][] {
    return [...this.notaDe];
  }

  /** Pasan a ser esas (sin ninguna: se borran todas). */
  cargar(pares: [string, string][] = []): void {
    this.notaDe = new Map(pares);
  }
}
