import type { EnvioDespertar } from './despertar';
import type { EntornoDespertarGuiado, Envio } from './tiposGuiado';

/**
 * Una cosa cada vez: a un jugador no se le manda un despertar mientras no haya
 * dicho «Entendido» al anterior. Lo que llega mientras tanto espera en la cola de
 * su asiento, en orden. Un asiento libre no contesta: no espera.
 */
export class ColaDespertares {
  /** Lo que espera a que el jugador del asiento diga «Entendido» a lo anterior, por asiento. */
  private colas = new Map<string, Envio[]>();

  constructor(private readonly entorno: Pick<EntornoDespertarGuiado, 'ctx' | 'mandar' | 'porEntender'>) {}

  /**
   * Le manda algo a un asiento o, si aún no ha entendido lo anterior (o hay cola), lo
   * pone a la cola. El «Entendido» del narrador (a lo que ha elegido) no es un
   * despertar: va siempre, y cierra lo anterior.
   */
  entregar(jugadorId: string, { envio, eleccion, porOtros }: Envio): void {
    if (envio.ficha === 'entendido') return this.cerrar(jugadorId, envio);
    const cola = this.colas.get(jugadorId) ?? [];
    const ocupado = !!this.entorno.ctx.plaza().find((a) => a.id === jugadorId)?.participanteId;
    if (ocupado && (cola.length || this.entorno.porEntender(jugadorId))) this.colas.set(jugadorId, [...cola, { envio, eleccion, porOtros }]);
    else this.entorno.mandar(jugadorId, envio, eleccion, porOtros);
  }

  private cerrar(jugadorId: string, entendido: EnvioDespertar): void {
    this.entorno.mandar(jugadorId, entendido);
    this.alEntender(jugadorId);
  }

  /** Lo último de un asiento ya está entendido: se le manda lo siguiente de su cola, si hay. */
  alEntender(jugadorId: string): void {
    const [siguiente, ...resto] = this.colas.get(jugadorId) ?? [];
    if (!siguiente) return;
    if (resto.length) this.colas.set(jugadorId, resto);
    else this.colas.delete(jugadorId);
    this.entorno.mandar(jugadorId, siguiente.envio, siguiente.eleccion, siguiente.porOtros);
  }

  /** Si a ese asiento le espera en la cola una petición para que elija (aún no se le ha pedido). */
  esperaEleccion(jugadorId: string): boolean {
    return !!this.colas.get(jugadorId)?.some((e) => e.eleccion);
  }

  /** Todas, por asiento (para guardarlas). */
  pares(): [string, Envio[]][] {
    return [...this.colas];
  }

  /** Pasan a ser esas (sin ninguna: se vacían). */
  cargar(pares: [string, Envio[]][] = []): void {
    this.colas = new Map(pares);
  }
}
