import type { EntornoVotacion, Nominacion, NominacionInterna, Votacion } from './nominacion';

/** La nominación en curso y el récord de votos del día, con lo que se calcula de ellos. */
export class EstadoNominaciones {
  enCurso: NominacionInterna | null = null;
  /** Los votos de la votación de hoy que más tuvo (de las que llegaron a los necesarios), o null. */
  maximoDelDia: number | null = null;

  constructor(private readonly entorno: EntornoVotacion) {}

  /** La nominación en curso (la de verdad), si sus dos asientos siguen en la plaza (ver Nominaciones.alQuitarAsiento). */
  vigente(): NominacionInterna | null {
    const n = this.enCurso;
    const existe = (id: string) => this.entorno.plaza().some((a) => a.id === id);
    return n && existe(n.desde) && existe(n.hasta) ? n : null;
  }

  /** La nominación vigente y su votación, si se está votando (sin terminar); o null. */
  votando(): { n: NominacionInterna; v: Votacion } | null {
    const n = this.vigente();
    return n?.votacion && !n.votacion.terminada ? { n, v: n.votacion } : null;
  }

  /**
   * Los votos que hacen falta si el narrador no dice otra cosa: la mitad de las
   * fichas vivas, redondeando hacia arriba; y si ya ha habido hoy una votación
   * que llegó a los necesarios, al menos uno más que la que más tuvo. Nunca menos de 1.
   * En una expulsión, siempre la mitad de los asientos (vivos o muertos), redondeando hacia arriba.
   */
  votosPorDefecto(expulsion = false): number {
    if (expulsion) return Math.max(1, Math.ceil(this.entorno.plaza().length / 2));
    const vivos = this.entorno.plaza().filter((a) => !a.muerto).length;
    // Con el Voudon vivo no hace falta la mitad: basta 1 (y superar la que más tuvo hoy)
    const mayoria = this.entorno.mayoria(vivos);
    return Math.max(1, mayoria, this.maximoDelDia === null ? 0 : this.maximoDelDia + 1);
  }

  /** La nominación vigente (una copia), con los votos que hacen falta. El Organ Grinder esconde las nominaciones, no las expulsiones. */
  nominacion(): Nominacion | null {
    const actual = this.vigente();
    if (!actual) return null;
    const { votosElegidos, palabra: _, porDefectoAlTerminar, votacion, ...resto } = actual;
    // Votada, los de cuando terminó (no cambian al quedar el récord de esta votación)
    const votosNecesariosPorDefecto = porDefectoAlTerminar ?? this.votosPorDefecto(actual.expulsion);
    const votos = { votosNecesarios: votosElegidos ?? votosNecesariosPorDefecto, votosNecesariosPorDefecto };
    const privada = this.entorno.secreta() && !actual.expulsion;
    return { ...resto, votacion: votacion ? { ...votacion, resultados: { ...votacion.resultados } } : null, ...votos, privada };
  }
}
