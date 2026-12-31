import { Revelando } from '../../models/narradorVirtual/etapas/Revelando';
import { DECLARACIONES_DIA } from '../../models/personajes';
import type { ResultadoDeclaracion } from '../../models/personajes/DeclaracionDia';
import type { EtapaEnCurso } from './EtapaEnCurso';
import type { PiezasMotor } from './piezasNarradorVirtual';

type Contar = NonNullable<Extract<ResultadoDeclaracion, { contar?: unknown }>['contar']>;

/**
 * Las declaraciones del día que los jugadores hacen al narrador virtual (ver
 * models/personajes). Las públicas se cuentan a todos con sus pausas: hasta que
 * acaba de contar una, no se hace otra.
 */
export class DeclaracionesNarrador {
  private contando = false;

  constructor(
    private readonly piezas: PiezasMotor,
    private readonly enCurso: EtapaEnCurso,
  ) {}

  /** Un jugador hace una declaración: lo que se le contesta, o el error. */
  async declarar(jugador: string, id: string, datos: unknown): Promise<{ error: string } | { valor?: string }> {
    const declaracion = DECLARACIONES_DIA.find((d) => d.id === id);
    if (!declaracion) return { error: 'Esa declaración no existe.' };
    if (!this.enCurso.actual() || !this.piezas.juego.narrador.actual()) return { error: 'La sala no tiene narrador virtual.' };
    if (declaracion.publica && this.contando) return { error: 'Espera a que el narrador termine de contar lo anterior.' };
    const r = await declaracion.declarar(this.enCurso.contexto(), jugador, datos);
    if ('error' in r) return r;
    if (r.contar) this.contar(() => r.contar!());
    return r.valor === undefined ? {} : { valor: r.valor };
  }

  /** Se cuenta con pausas (sin hacer esperar a quien lo pide); si se acaba la partida, se revela. */
  private contar(contar: Contar): void {
    this.contando = true;
    const alAcabar = async (ganador: Awaited<ReturnType<Contar>>) => {
      if (ganador && this.piezas.juego.narrador.actual()) await this.enCurso.pasarA(new Revelando(ganador));
    };
    void contar().then(alAcabar).finally(() => (this.contando = false));
  }
}
