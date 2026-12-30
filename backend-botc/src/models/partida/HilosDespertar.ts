import type { MensajeDespertar } from './despertar';
import type { Jugador } from './Jugador';

/** Un despertar abierto: el jugador, quién lo jugaba al abrirlo y lo que se han dicho. */
export interface HiloDespertar {
  jugador: string;
  ocupante: string | null;
  mensajes: MensajeDespertar[];
}

/** El hilo tiene algo del narrador que cumple eso (si no se dice, cualquier cosa). */
export const delNarrador = (hilo: HiloDespertar, cumple: (m: MensajeDespertar) => boolean = () => true): boolean =>
  hilo.mensajes.some((m) => m.autor === 'narrador' && cumple(m));

/**
 * Los despertares abiertos de la noche: uno por asiento, con quién estaba sentado
 * al abrirlo (null: estaba libre; un asiento libre cuenta como un jugador más).
 */
export class HilosDespertar {
  private hilos: HiloDespertar[] = [];

  constructor(
    /** Los jugadores de la plaza como están ahora. */
    private readonly plaza: () => readonly Jugador[],
  ) {}

  /**
   * Los que siguen abiertos: si el jugador de un asiento se levanta, cambia de
   * asiento, alguien se sienta en el que estaba libre o el asiento se quita, ese
   * despertar ya no cuenta (lo dicho era para otro). Al leer no se quita nada: se
   * quitan al cambiar los despertares (ver podar).
   */
  alDia(): HiloDespertar[] {
    const plaza = this.plaza();
    return this.hilos.filter((h) => plaza.some((a) => a.id === h.jugador && a.participanteId === h.ocupante));
  }

  /** El de un asiento, si sigue abierto. */
  de(jugadorId: string): HiloDespertar | undefined {
    return this.alDia().find((h) => h.jugador === jugadorId);
  }

  /** Se quitan los despertares que ya no cuentan (ver alDia). */
  podar(): void {
    this.hilos = this.alDia();
  }

  /** Abre el de ese jugador (si ya lo tiene, no hace nada). */
  abrir(jugador: Jugador): void {
    this.podar();
    if (!this.de(jugador.id)) this.hilos.push({ jugador: jugador.id, ocupante: jugador.participanteId, mensajes: [] });
  }

  /** Se acaban todos (al amanecer o en otra partida). */
  cerrarTodos(): void {
    this.hilos = [];
  }

  /** Una copia de los despertares abiertos, para volver a ellos (ver restaurar). */
  instantanea(): HiloDespertar[] {
    return structuredClone(this.hilos);
  }

  /** Vuelven los despertares de una instantánea. */
  restaurar(hilos: readonly HiloDespertar[]): void {
    this.hilos = structuredClone([...hilos]);
  }
}
