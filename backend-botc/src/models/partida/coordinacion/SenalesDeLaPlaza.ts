import type { Participante } from '../../sala/Participantes';
import type { Sala } from '../../sala/Sala';
import type { Partida } from '../Partida';
import type { Senalamientos } from '../Senalamientos';

type Piezas = Pick<Partida, 'senalamientos' | 'jugadorDe' | 'cronista' | 'lilMonsta'>;

/** Los señalamientos en la plaza: quién baja la mano al empezar uno y lo que se apunta al señalar. */
export class SenalesDeLaPlaza {
  constructor(
    private readonly p: Piezas,
    private readonly sala: Sala,
  ) {}

  /**
   * Mientras hay un señalamiento (también congelado, hasta que el narrador lo quite),
   * quien lo ve no levanta la mano: las manos de señalar van en las fichas. De noche,
   * quien no lo ve sigue igual (así no sabe que lo hay).
   */
  manosBloqueadas(participante: Participante): boolean {
    return this.p.senalamientos.veSenalamiento(participante);
  }

  /** Empieza un señalamiento (ver Senalamientos.empezar); quien lo ve baja la mano (no se puede levantar mientras dure). Devuelve el error, si lo hay. */
  empezar(datos: Parameters<Senalamientos['empezar']>[0]): string | null {
    const error = this.p.senalamientos.empezar(datos);
    if (error) return error;
    const laBajan = this.sala.participantes.participantes().filter((p) => p.manoLevantada && this.manosBloqueadas(p));
    for (const participante of laBajan) this.sala.participantes.manos.levantar(participante.id, false);
    return null;
  }

  /**
   * El jugador de un asiento que señala, señala a otro (null: deja de señalar).
   * Con Lil' Monsta, cuando todos los esbirros sentados señalan al mismo, se
   * congela y ese lleva su «Is The Demon». Devuelve el error, si lo hay.
   */
  senalar(participanteId: string, objetivo: string | null): string | null {
    const error = this.p.senalamientos.senalar(participanteId, objetivo);
    if (error) return error;
    const desde = this.p.jugadorDe(participanteId);
    if (desde) this.apuntar(desde.id, objetivo);
    if (objetivo !== null && this.p.senalamientos.senalamiento()?.tipo === 'lilmonsta') this.p.lilMonsta.resolver();
    return error;
  }

  private apuntar(desde: string, objetivo: string | null): void {
    const { cronista } = this.p;
    cronista.anotar({ tipo: 'senala', asiento: cronista.asiento(desde), objetivo: objetivo === null ? null : cronista.asiento(objetivo) });
  }
}
