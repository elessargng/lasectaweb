import type { Jugador } from '../partida/Jugador';
import type { ContextoReglas, ReglaPersonaje } from './ReglaPersonaje';

/** Lo que dicen las reglas de los personajes sobre las votaciones: quién vota, cuánto vale su voto y cómo se vota. */
export class ReglasDeVoto {
  constructor(
    private readonly ctx: ContextoReglas,
    private readonly reglas: readonly ReglaPersonaje[],
  ) {}

  /**
   * Si quien se sienta en el asiento puede votar: lo que diga la primera regla que
   * decida o, si no, que no sea un muerto que ya ha gastado su voto.
   */
  puedeVotar(jugador: Jugador): boolean {
    for (const r of this.reglas) {
      const decide = r.puedeVotar?.(this.ctx, jugador);
      if (decide !== undefined) return decide;
    }
    return !(jugador.muerto && jugador.votoGastado);
  }

  /** Un muerto que vota desde este asiento no gasta su voto. */
  votaSinGastar(jugador: Jugador): boolean {
    return this.reglas.some((r) => r.votaSinGastar?.(this.ctx, jugador));
  }

  votaDoble(jugador: Jugador): boolean {
    return this.reglas.some((r) => r.votaDoble?.(this.ctx, jugador));
  }

  /** Lo que vale el voto de quien se sienta en el asiento: 1 por lo que lo multiplique cada regla. */
  valorDelVoto(jugador: Jugador, dosManos: boolean): number {
    return this.reglas.reduce((valor, r) => valor * (r.multiplicaVoto?.(this.ctx, jugador, dosManos) ?? 1), 1);
  }

  /** Los votos que hacen falta para la calavera con tantas fichas vivas: los de una regla o la mitad, hacia arriba. */
  mayoria(vivos: number): number {
    for (const r of this.reglas) {
      const votos = r.mayoria?.(this.ctx);
      if (votos !== undefined) return votos;
    }
    return Math.ceil(vivos / 2);
  }

  votacionSecreta(): boolean {
    return this.reglas.some((r) => r.votacionSecreta?.(this.ctx));
  }

  soloVecinos(): boolean {
    return this.reglas.some((r) => r.soloVecinos?.(this.ctx));
  }
}
