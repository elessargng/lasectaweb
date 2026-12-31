import { randomUUID } from 'crypto';
import type { Conversacion } from '../conversaciones';
import { ConversacionError } from './ConversacionError';
import { InvitacionesPendientes } from './InvitacionesPendientes';

export { ConversacionError };

/** Las conversaciones que hay abiertas (y sus invitaciones pendientes). No comprueba quién puede qué (ver PermisoDeConversar). */
export class ConversacionesAbiertas {
  private conversaciones: Conversacion[] = [];
  /** Las invitaciones y las peticiones para unirse, pendientes. */
  readonly invitaciones = new InvitacionesPendientes((id) => this.conversaciones.find((c) => c.id === id)?.miembros);

  /** Todas las conversaciones, con sus oyentes (copias). */
  lista(): Conversacion[] {
    return this.conversaciones.map((c) => ({ ...c, miembros: [...c.miembros], oyentes: [...c.oyentes] }));
  }

  /** La conversación en la que está alguien (como miembro u oyente), o undefined. */
  deParticipante(id: string): Conversacion | undefined {
    return this.conversaciones.find((c) => c.miembros.includes(id) || c.oyentes.includes(id));
  }

  /** La conversación en la que alguien habla, o undefined. */
  deMiembro(id: string): Conversacion | undefined {
    return this.conversaciones.find((c) => c.miembros.includes(id));
  }

  /** Si alguien está en una conversación como miembro (habla y se le ve). */
  esMiembro(id: string): boolean {
    return !!this.deMiembro(id);
  }

  /** Esa conversación, si sigue. Lanza ConversacionError si ya ha terminado. */
  buscar(conversacionId: string): Conversacion {
    const conversacion = this.conversaciones.find((c) => c.id === conversacionId);
    if (!conversacion) throw new ConversacionError('Esa conversación ya ha terminado.');
    return conversacion;
  }

  /** El invitado entra en la conversación del anfitrión o, si no hablaba en ninguna, empiezan una los dos. Devuelve si es nueva. */
  juntar(anfitrion: string, invitado: string): boolean {
    const suya = this.deMiembro(anfitrion);
    if (suya) suya.miembros.push(invitado);
    else this.conversaciones.push({ id: randomUUID(), miembros: [anfitrion, invitado], oyentes: [] });
    return !suya;
  }

  /** Alguien sale de su conversación (si no queda ningún miembro, se termina). */
  salir(id: string): void {
    this.podar((m) => m !== id, (o) => o !== id);
  }

  /** Se terminan todas y caducan las invitaciones. */
  vaciar(): void {
    this.conversaciones = [];
    this.invitaciones.vaciar();
  }

  /** Se quedan los miembros y los oyentes que cumplen eso; las conversaciones sin miembros se terminan. */
  podar(conversa: (id: string) => boolean, escucha: (id: string) => boolean): void {
    for (const c of this.conversaciones) {
      c.miembros = c.miembros.filter(conversa);
      c.oyentes = c.oyentes.filter(escucha);
    }
    this.conversaciones = this.conversaciones.filter((c) => c.miembros.length > 0);
  }

  /** Cómo están ahora, para saber si han cambiado. */
  huella(): string {
    return JSON.stringify([this.conversaciones, this.invitaciones.todas()]);
  }
}
