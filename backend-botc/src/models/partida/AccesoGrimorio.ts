import type { EstadoAccesoGrimorio } from '../sala/persona';

/**
 * Quién ha pedido ver el grimorio del narrador y a quién se le ha concedido (ver
 * ParticipanteDto.accesoGrimorio). Lo concedido se recuerda por el «recuerdo» de
 * cada uno (su cuenta o su navegador, ver Participantes.recuerdoDe), así que lo
 * recupera si sale de la sala y vuelve; lo solicitado es de su participante y se
 * pierde al salir. No comprueba permisos.
 */
export class AccesoGrimorio {
  /** Los recuerdos de quienes lo ven. */
  private concedidos = new Set<string>();
  /** Los participantes que lo han pedido. */
  private solicitados = new Set<string>();

  constructor(
    /** Por lo que se reconoce a un participante si sale y vuelve; null si no está. */
    private readonly recuerdoDe: (participanteId: string) => string | null,
    private readonly esVisitante: (participanteId: string) => boolean,
  ) {}

  de(participanteId: string): EstadoAccesoGrimorio {
    const recuerdo = this.recuerdoDe(participanteId);
    if (recuerdo && this.concedidos.has(recuerdo)) return 'concedido';
    return this.solicitados.has(participanteId) ? 'solicitado' : 'ninguno';
  }

  cambiar(participanteId: string, acceso: EstadoAccesoGrimorio): void {
    const recuerdo = this.recuerdoDe(participanteId);
    if (!recuerdo) return;
    this.solicitados.delete(participanteId);
    this.concedidos.delete(recuerdo);
    if (acceso === 'solicitado') this.solicitados.add(participanteId);
    if (acceso === 'concedido') this.concedidos.add(recuerdo);
  }

  /**
   * El narrador responde a un visitante que pide ver el grimorio: se lo concede (y ya
   * no lo pierde mientras sea visitante: lo ha visto) o no. Devuelve el error, si lo hay.
   */
  responder(participanteId: string, conceder: boolean): string | null {
    if (!this.esVisitante(participanteId)) return 'Esa persona ya no es visitante de la sala.';
    if (this.de(participanteId) !== 'solicitado') return 'Esa persona ya no lo está pidiendo.';
    this.cambiar(participanteId, conceder ? 'concedido' : 'ninguno');
    return null;
  }

  /** Lo ha expulsado un narrador: si vuelve, no lo recupera. */
  alExpulsar(participanteId: string, recuerdo: string): void {
    this.solicitados.delete(participanteId);
    this.concedidos.delete(recuerdo);
  }

  /**
   * Otra partida: quien veía el grimorio deja de verlo (y puede volver a sentarse),
   * también quien había salido de la sala. Las peticiones pendientes siguen.
   */
  nuevaPartida(): void {
    this.concedidos.clear();
  }
}
