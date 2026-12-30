import type { EntornoVotacion } from './nominacion';

/** Lo siguiente que toca en la nominación, con el tiempo: el fin de la cuenta atrás o el próximo paso de la votación. */
export class RelojNominacion {
  private temporizador: NodeJS.Timeout | null = null;

  constructor(private readonly entorno: Pick<EntornoVotacion, 'sola' | 'segundosPorFicha'>) {}

  parar(): void {
    if (this.temporizador) clearTimeout(this.temporizador);
    this.temporizador = null;
  }

  /** Dentro de ese tiempo se hace eso, por la historia de la partida (lo que hubiera pendiente, ya no). */
  dentroDe(ms: number, hacer: () => void): void {
    this.parar();
    this.temporizador = setTimeout(() => this.entorno.sola('dia:votacion', hacer), ms);
  }

  /** Cuando la aguja llegue a la ficha siguiente. */
  enLaSiguienteFicha(hacer: () => void): void {
    this.dentroDe(this.entorno.segundosPorFicha() * 1000, hacer);
  }
}
