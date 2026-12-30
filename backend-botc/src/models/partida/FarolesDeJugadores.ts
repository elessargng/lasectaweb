import { NUM_FAROLES } from './alineamiento';
import type { Jugador } from './Jugador';

/** Las casillas de farol, todas vacías. */
export const farolesVacios = (): (string | null)[] => Array.from({ length: NUM_FAROLES }, () => null);

/** Los faroles de un jugador, con quién lo jugaba al ponerlos y el que dice usar. */
export interface FarolesDeJugador {
  ocupante: string | null;
  faroles: (string | null)[];
  enUso: string | null;
}

/**
 * Los faroles de cada jugador (por su id; van con él si cambia de silla), con
 * quién lo jugaba al ponerlos: si lo juega otro (o nadie), dejan de valer, como los despertares.
 */
export class FarolesDeJugadores {
  private porJugador = new Map<string, FarolesDeJugador>();

  /** Los suyos, si siguen siendo de quien lo juega. */
  private suyos(jugador: Jugador): FarolesDeJugador | null {
    const f = this.porJugador.get(jugador.id);
    return f && f.ocupante === jugador.participanteId ? f : null;
  }

  /** Los faroles del jugador, si siguen siendo de quien lo juega. */
  de(jugador: Jugador): (string | null)[] {
    return [...(this.suyos(jugador)?.faroles ?? farolesVacios())];
  }

  /** El farol que dice usar el jugador, si sigue siendo de quien lo juega (y sigue entre sus faroles). */
  enUso(jugador: Jugador): string | null {
    return this.suyos(jugador)?.enUso ?? null;
  }

  /** Los de ese jugador pasan a ser esos; el que usaba, si ya no está entre ellos, deja de usarlo. */
  guardar(jugador: Jugador, faroles: (string | null)[], enUso: string | null): void {
    this.porJugador.set(jugador.id, { ocupante: jugador.participanteId, faroles, enUso: enUso && faroles.includes(enUso) ? enUso : null });
  }

  vaciar(): void {
    this.porJugador.clear();
  }

  /** Todos, por el id de su jugador (para guardarlos). */
  todos(): [string, FarolesDeJugador][] {
    return [...this.porJugador];
  }

  cargar(todos: [string, FarolesDeJugador][]): void {
    this.porJugador = new Map(todos);
  }
}
