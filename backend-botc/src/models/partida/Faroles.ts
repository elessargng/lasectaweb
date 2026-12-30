import { NUM_FAROLES } from './alineamiento';
import { FarolesDeJugadores, farolesVacios, type FarolesDeJugador } from './FarolesDeJugadores';
import type { PersonajeDeGuion } from '../catalogo/PersonajeDeGuion';
import type { Jugador } from './Jugador';
import type { Diario } from './eventos';

export { farolesVacios };

/** Las casillas con `personajeId` en `posicion` (fuera de cualquier otra en la que estuviera). */
function ponerEnCasilla(casillas: (string | null)[], posicion: number, personajeId: string | null): (string | null)[] {
  const nuevas = casillas.map((id) => (personajeId && id === personajeId ? null : id));
  nuevas[posicion] = personajeId;
  return nuevas;
}

/**
 * Los faroles para el demonio: los que prepara el narrador y los de cada asiento
 * (los que se pone su jugador o le copia el narrador). Solo van personajes del
 * guion, en una de sus casillas. Lo que se cambia se apunta en el diario. No
 * comprueba permisos.
 */
export class Faroles {
  /** Los faroles que el narrador prepara para el demonio (ver SalaDto.faroles). */
  private delNarrador: (string | null)[] = farolesVacios();

  /** Los de cada jugador (los que se pone él o le copia el narrador). */
  private readonly deJugadores = new FarolesDeJugadores();

  constructor(
    /** Los jugadores de la plaza, en orden. */
    private readonly plaza: () => readonly Jugador[],
    private readonly diario: Diario,
    /** Un personaje del guion (o del catálogo). */
    private readonly personaje: (id: string) => PersonajeDeGuion | undefined,
  ) {}

  faroles(): (string | null)[] {
    return [...this.delNarrador];
  }

  /**
   * Pone un personaje en una casilla de farol del narrador (o la vacía, con
   * null). Si ya estaba en otra casilla, sale de ella. Devuelve el error, si lo hay.
   */
  ponerFarol(posicion: number, personajeId: string | null): string | null {
    const error = this.noVale(posicion, personajeId);
    if (error) return error;
    this.delNarrador = ponerEnCasilla(this.delNarrador, posicion, personajeId);
    this.diario.anotar({ tipo: 'farol', asiento: null, posicion, personaje: personajeId });
    return null;
  }

  /** Los faroles del jugador, si siguen siendo de quien lo juega. */
  deJugador(jugador: Jugador): (string | null)[] {
    return this.deJugadores.de(jugador);
  }

  /** El farol que dice usar el jugador, si sigue siendo de quien lo juega (y sigue entre sus faroles). */
  enUso(jugador: Jugador): string | null {
    return this.deJugadores.enUso(jugador);
  }

  /**
   * Pone un farol en una casilla de un asiento (o la vacía). Si el que usaba ya no
   * está, deja de usarlo. Devuelve el error, si lo hay.
   */
  ponerFarolAsiento(jugadorId: string, posicion: number, personajeId: string | null): string | null {
    const error = this.noVale(posicion, personajeId);
    if (error) return error;
    const jugador = this.plaza().find((j) => j.id === jugadorId);
    if (jugador) this.deJugadores.guardar(jugador, ponerEnCasilla(this.deJugador(jugador), posicion, personajeId), this.enUso(jugador));
    this.diario.anotar({ tipo: 'farol', asiento: this.diario.asiento(jugadorId), posicion, personaje: personajeId });
    return null;
  }

  /** Cambia de una vez los faroles de un asiento (los que le ha enseñado el narrador). */
  copiarFaroles(jugadorId: string, personajes: readonly string[]): void {
    const jugador = this.plaza().find((j) => j.id === jugadorId);
    if (jugador) this.deJugadores.guardar(jugador, farolesVacios().map((_, i) => personajes[i] ?? null), this.enUso(jugador));
    this.diario.anotar({ tipo: 'copiaFaroles', asiento: this.diario.asiento(jugadorId), personajes: [...personajes] });
  }

  /** El asiento dice usar uno de sus faroles (o ninguno, con null). Devuelve el error, si lo hay. */
  usarFarol(jugadorId: string, personajeId: string | null): string | null {
    const jugador = this.plaza().find((j) => j.id === jugadorId);
    if (!jugador) return 'Ese asiento ya no existe.';
    const faroles = this.deJugador(jugador);
    if (personajeId !== null && !faroles.includes(personajeId)) return 'Ese personaje no está entre tus faroles.';
    this.deJugadores.guardar(jugador, faroles, personajeId);
    this.diario.anotar({ tipo: 'usaFarol', asiento: this.diario.asiento(jugadorId), personaje: personajeId });
    return null;
  }

  /** Si no existe esa casilla o el personaje no está en el guion, por qué. */
  private noVale(posicion: number, personajeId: string | null): string | null {
    if (!Number.isInteger(posicion) || posicion < 0 || posicion >= NUM_FAROLES) return 'Esa casilla de farol no existe.';
    return personajeId === null || this.personaje(personajeId) ? null : 'Ese personaje no está en el guion.';
  }

  /** Otra partida (u otro guion): todos vacíos. */
  vaciar(): void {
    this.delNarrador = farolesVacios();
    this.deJugadores.vaciar();
  }

  /** Una copia de los faroles, para volver a ellos (ver restaurar). */
  instantanea(): InstantaneaFaroles {
    return structuredClone({ delNarrador: this.delNarrador, deJugadores: this.deJugadores.todos() });
  }

  restaurar(instantanea: InstantaneaFaroles): void {
    const { delNarrador, deJugadores } = structuredClone(instantanea);
    this.delNarrador = delNarrador;
    this.deJugadores.cargar(deJugadores);
  }
}

/** Los faroles en un momento (ver Faroles.instantanea). */
export interface InstantaneaFaroles {
  delNarrador: (string | null)[];
  deJugadores: [string, FarolesDeJugador][];
}
