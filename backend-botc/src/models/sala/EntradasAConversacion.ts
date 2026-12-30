import type { ConversacionesAbiertas } from './ConversacionesAbiertas';
import type { PermisoDeConversar } from './PermisoDeConversar';

/** Cómo se entra en una conversación: al aceptarse una invitación o una petición, sin invitación (el narrador) o a escuchar. */
export class EntradasAConversacion {
  constructor(
    private readonly abiertas: ConversacionesAbiertas,
    private readonly permiso: PermisoDeConversar,
  ) {}

  /** Aceptada su invitación, el invitado entra en la conversación del anfitrión o, si no hablaba en ninguna, empiezan una los dos. */
  juntar(anfitrion: string, invitado: string): void {
    // Quien estaba escuchando otra conversación la deja (también quien invita)
    this.abiertas.salir(invitado);
    if (!this.abiertas.esMiembro(anfitrion)) this.abiertas.salir(anfitrion);
    // En una nueva, quien invitaba también entra
    if (this.abiertas.juntar(anfitrion, invitado)) this.haEntrado(anfitrion);
    this.haEntrado(invitado);
  }

  /** Un narrador entra en una conversación como miembro (sin invitación). */
  entrar(yoId: string, conversacionId: string): void {
    this.permiso.paraEntrar(yoId, conversacionId);
    this.unir(yoId, conversacionId);
  }

  /** Alguien entra en una conversación: al aceptarse su petición o, si narra, sin más (si estaba en otra, la deja). */
  unir(id: string, conversacionId: string): void {
    this.permiso.paraUnir(id);
    this.abiertas.salir(id);
    this.abiertas.buscar(conversacionId).miembros.push(id);
    this.haEntrado(id);
  }

  /** Un visitante o un narrador entra a escuchar una conversación (sin invitación; no le ven los jugadores). */
  escuchar(yoId: string, conversacionId: string): void {
    this.permiso.paraEscuchar(yoId);
    const conversacion = this.abiertas.buscar(conversacionId);
    this.abiertas.salir(yoId);
    conversacion.oyentes.push(yoId);
  }

  private haEntrado(id: string): void {
    this.abiertas.invitaciones.haEntrado(id, this.permiso.narra(id));
  }
}
