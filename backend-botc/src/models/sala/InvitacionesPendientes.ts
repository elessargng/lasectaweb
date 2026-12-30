import { randomUUID } from 'crypto';
import type { Invitacion } from '../conversaciones';
import { ConversacionError } from './ConversacionError';

/** Las invitaciones a conversar y las peticiones para unirse a una conversación, pendientes de contestar. */
export class InvitacionesPendientes {
  private invitaciones: Invitacion[] = [];

  constructor(
    /** Los miembros de una conversación, o undefined si ya ha terminado. */
    private readonly miembros: (conversacionId: string) => string[] | undefined,
  ) {}

  /** Las invitaciones pendientes en las que está alguien (las que hace y las que recibe). */
  invitacionesDe(id: string): Invitacion[] {
    return this.invitaciones.filter((i) => this.laVe(i, id)).map((i) => ({ ...i }));
  }

  /** Quien hace la invitación o la petición, y quien la recibe (en una petición, cualquier miembro). */
  private laVe(i: Invitacion, id: string): boolean {
    if (i.de === id) return true;
    return i.conversacion ? !!this.miembros(i.conversacion)?.includes(id) : i.para === id;
  }

  /** La invitación directa (no una petición) que uno le ha hecho a otro, o undefined. */
  directa(de: string, para: string): Invitacion | undefined {
    return this.invitaciones.find((i) => !i.conversacion && i.de === de && i.para === para);
  }

  /** Si uno ya ha invitado a otro (o le ha pedido unirse a la suya). */
  invitado(de: string, para: string): boolean {
    return this.invitaciones.some((i) => i.de === de && i.para === para);
  }

  /** Si alguien ya ha pedido unirse a esa conversación. */
  pedida(de: string, conversacionId: string): boolean {
    return this.invitaciones.some((i) => i.de === de && i.conversacion === conversacionId);
  }

  /** La invitación (o petición) que alguien puede contestar. Lanza ConversacionError si ya no está. */
  recibida(yoId: string, invitacionId: string): Invitacion {
    const invitacion = this.invitaciones.find((i) => i.id === invitacionId && i.de !== yoId && this.laVe(i, yoId));
    if (!invitacion) throw new ConversacionError('Esa invitación ya no está.');
    return invitacion;
  }

  /** Apunta una invitación (o una petición) nueva y devuelve una copia. */
  apuntar(datos: Omit<Invitacion, 'id'>): Invitacion {
    const invitacion: Invitacion = { id: randomUUID(), ...datos };
    this.invitaciones.push(invitacion);
    return { ...invitacion };
  }

  /** Quita una invitación; con `de`, solo si es suya. */
  retirar(invitacionId: string, de?: string): void {
    this.invitaciones = this.invitaciones.filter((i) => !(i.id === invitacionId && (de === undefined || i.de === de)));
  }

  /**
   * Alguien acaba de entrar en una conversación: las llamadas que tenía
   * pendientes (las que le hacían y sus peticiones para unirse a otras) se
   * cancelan solas, salvo las que le hacen al narrador, que las va atendiendo.
   * Sus invitaciones a otros siguen: quien acepte, entra en la suya.
   */
  haEntrado(id: string, narra: boolean): void {
    this.invitaciones = this.invitaciones.filter((i) => (i.para !== id || (narra && !i.conversacion)) && !(i.de === id && i.conversacion));
  }

  /**
   * Caducan las invitaciones de quien ya no conversa (o a quien ya no conversa) y las
   * peticiones a una conversación que ha terminado o en la que ya está quien la pedía.
   */
  caducar(conversa: (id: string) => boolean): void {
    const pendiente = (i: Invitacion) => this.miembros(i.conversacion ?? '')?.includes(i.de) === false;
    this.invitaciones = this.invitaciones.filter((i) => conversa(i.de) && (i.conversacion ? pendiente(i) : conversa(i.para)));
  }

  /** Caducan todas. */
  vaciar(): void {
    this.invitaciones = [];
  }

  /** Todas, como están (para saber si han cambiado). */
  todas(): readonly Invitacion[] {
    return this.invitaciones;
  }
}
