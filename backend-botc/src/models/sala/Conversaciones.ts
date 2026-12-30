import type { Conversacion, Invitacion } from '../conversaciones';
import type { SalaDeJuego } from '../SalaDeJuego';
import { ConversacionError } from './ConversacionError';
import { ConversacionesAbiertas } from './ConversacionesAbiertas';
import { EntradasAConversacion } from './EntradasAConversacion';
import { InvitacionesAConversar } from './InvitacionesAConversar';
import { LimpiezaConversaciones } from './LimpiezaConversaciones';
import { PermisoDeConversar } from './PermisoDeConversar';
import { PermisoDeInvitar } from './PermisoDeInvitar';

export { ConversacionError };

/**
 * Las conversaciones privadas de la sala (por voz y vídeo), aparte de la plaza.
 *
 * - Miembros: jugadores y narradores. Se entra por invitación y solo al aceptarla
 *   (también quien invita, si no estaba ya en una). De día invita cualquier
 *   jugador o narrador; de noche, el narrador a quien quiera y los jugadores solo
 *   al narrador (para pedirle hablar). Si quien invita ya está en una
 *   conversación, quien acepta entra en ella.
 * - De noche, los jugadores solo ven las conversaciones en las que están (las
 *   demás no les llegan): no saben si el narrador conversa con otro, y su llamada
 *   le llega igual (como de día, ver más abajo).
 * - Los narradores pueden además entrar en cualquier conversación, sin invitación
 *   ni petición: entran como miembros (hablan y se les ve).
 * - Peticiones para unirse: quien podría invitar pide entrar en la conversación
 *   de alguien; la ven todos sus miembros y cualquiera la acepta o la rechaza.
 * - Oyentes: los visitantes y los narradores pueden escuchar cualquier
 *   conversación, sin invitación (p. ej. al seguir a un jugador). No hablan ni se
 *   ven, y los jugadores no saben que están (solo los narradores y los visitantes
 *   lo ven).
 * - Cada uno está en una como mucho (para aceptar una invitación hay que salir antes).
 *   Si a quien has llamado entra en otra, tu llamada se cancela sola.
 * - Salvo el narrador: a él se le llama aunque esté conversando con otros (no se
 *   pide unirse a su conversación), y si acepta sale de la suya y empieza una nueva
 *   con quien le llamó (o entra en la de quien le llamó). Las llamadas que le hacen
 *   no se cancelan al entrar él en otra: las va atendiendo.
 * - Al cambiar de noche a día (o al revés) se terminan todas y caducan las invitaciones.
 *   Limpiar el grimorio (vuelve a la preparación) no las termina: nadie sale de la suya.
 * - Con la Institutriz viva, un jugador solo conversa con sus vecinos de plaza: quien
 *   entra en una conversación tiene que ser vecino de todos los jugadores que hay en ella.
 * - Quien deja de poder estar (cambia de papel o se va) sale. Si queda un solo
 *   miembro, la conversación sigue hasta que sale él: cada uno decide en sus
 *   preferencias si sale automáticamente (lo hace su navegador). Sin miembros
 *   se termina.
 *
 * En memoria, como la sala.
 */
export class Conversaciones {
  private readonly abiertas = new ConversacionesAbiertas();
  private readonly entradas: EntradasAConversacion;
  private readonly invitaciones: InvitacionesAConversar;
  private readonly limpieza: LimpiezaConversaciones;

  constructor(juego: SalaDeJuego) {
    const { abiertas } = this;
    const permiso = new PermisoDeConversar(juego, abiertas);
    this.entradas = new EntradasAConversacion(abiertas, permiso);
    this.invitaciones = new InvitacionesAConversar({ abiertas, permiso: new PermisoDeInvitar(juego, abiertas), entradas: this.entradas });
    this.limpieza = new LimpiezaConversaciones(juego.partida, permiso, abiertas);
  }

  /** Todas las conversaciones, con sus oyentes. */
  lista(): Conversacion[] {
    return this.abiertas.lista();
  }

  /** Las invitaciones pendientes en las que está alguien (las que hace y las que recibe). */
  invitacionesDe(id: string): Invitacion[] {
    return this.abiertas.invitaciones.invitacionesDe(id);
  }

  /** La conversación en la que está alguien (como miembro u oyente), o undefined. */
  deParticipante(id: string): Conversacion | undefined {
    return this.abiertas.deParticipante(id);
  }

  /** Si alguien está en una conversación como miembro (habla y se le ve). */
  esMiembro(id: string): boolean {
    return this.abiertas.esMiembro(id);
  }

  /** Invita a alguien a conversar (a una nueva o a la propia). Lanza ConversacionError si no se puede. */
  invitar(yoId: string, otroId: string): Invitacion {
    this.depurar();
    return this.invitaciones.invitar(yoId, otroId);
  }

  /** Pide unirse a la conversación en la que está otro. Lanza ConversacionError si no se puede. */
  pedirUnirse(yoId: string, otroId: string): Invitacion {
    this.depurar();
    return this.invitaciones.pedirUnirse(yoId, otroId);
  }

  /**
   * Acepta (o rechaza) una invitación. Al aceptar, entra en la conversación de
   * quien invitó o, si no estaba en ninguna, empiezan una los dos.
   */
  responder(yoId: string, invitacionId: string, aceptar: boolean): void {
    this.depurar();
    this.invitaciones.responder(yoId, invitacionId, aceptar);
  }

  /** Quien invitó la retira. */
  cancelar(yoId: string, invitacionId: string): void {
    this.invitaciones.cancelar(yoId, invitacionId);
  }

  /** Un narrador entra en una conversación como miembro (sin invitación). */
  entrar(yoId: string, conversacionId: string): void {
    this.depurar();
    this.entradas.entrar(yoId, conversacionId);
  }

  /** Un visitante o un narrador entra a escuchar una conversación (sin invitación; no le ven los jugadores). */
  escuchar(yoId: string, conversacionId: string): void {
    this.depurar();
    this.entradas.escuchar(yoId, conversacionId);
  }

  /** Alguien sale de su conversación (si no queda ningún miembro, se termina). */
  salir(id: string): void {
    this.abiertas.salir(id);
  }

  /** Pone las conversaciones al día con la sala (ver LimpiezaConversaciones). Devuelve si ha cambiado algo. */
  depurar(): boolean {
    return this.limpieza.depurar();
  }
}
