import type { Partida } from '../partida/Partida';
import type { ConversacionesAbiertas } from './ConversacionesAbiertas';
import { conversa, escucha, type PermisoDeConversar } from './PermisoDeConversar';

/** Pone las conversaciones al día con la sala y con la partida (ver depurar). */
export class LimpiezaConversaciones {
  private faseVista: string;
  /** Las veces que se ha limpiado el grimorio, la última vez que se miró. */
  private reiniciosVistos: number;

  constructor(
    private readonly partida: Partida,
    private readonly permiso: PermisoDeConversar,
    private readonly abiertas: ConversacionesAbiertas,
  ) {
    this.faseVista = this.claveFase();
    this.reiniciosVistos = partida.fases.actual().reinicios;
  }

  /**
   * Al cambiar de fase se terminan todas (y caducan las invitaciones), y también
   * fuera de los privados (el narrador virtual los cierra); quien ya no puede estar
   * sale; las que se quedan sin miembros se terminan; las invitaciones de quien se
   * ha ido caducan. Devuelve si ha cambiado algo.
   */
  depurar(): boolean {
    const antes = this.abiertas.huella();
    const otraFase = this.haCambiadoLaFase();
    if (otraFase || !this.partida.configuracion.privadosPermitidos()) this.abiertas.vaciar();
    const puede = this.permiso;
    this.abiertas.podar((id) => puede.sigue(id, conversa), (id) => puede.sigue(id, escucha));
    this.abiertas.invitaciones.caducar((id) => puede.sigue(id, conversa));
    return this.abiertas.huella() !== antes;
  }

  /** Si ha pasado de día a noche o al revés desde la última vez. Si el cambio es por limpiar el grimorio, no cuenta: las conversaciones siguen. */
  private haCambiadoLaFase(): boolean {
    const fase = this.claveFase();
    const { reinicios } = this.partida.fases.actual();
    const cambia = fase !== this.faseVista && reinicios === this.reiniciosVistos;
    this.faseVista = fase;
    this.reiniciosVistos = reinicios;
    return cambia;
  }

  /** Cambia al pasar de día a noche o de noche a día (la preparación cuenta como día). */
  private claveFase(): string {
    const { momento, numero, reinicios } = this.partida.fases.actual();
    return `${momento === 'noche' ? 'noche' : 'dia'}:${numero}:${reinicios}`;
  }
}
