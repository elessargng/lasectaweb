import type { Invitacion } from '../conversaciones';
import { ConversacionError } from './ConversacionError';
import type { ConversacionesAbiertas } from './ConversacionesAbiertas';
import type { EntradasAConversacion } from './EntradasAConversacion';
import type { PermisoDeInvitar } from './PermisoDeInvitar';

/** Hace eso; si no se puede (ConversacionError), devuelve false. */
function intentar(hacer: () => void): boolean {
  try {
    hacer();
    return true;
  } catch (e) {
    if (!(e instanceof ConversacionError)) throw e;
    return false;
  }
}

/** Lo que hace falta para invitar: las conversaciones abiertas, quién puede invitar y cómo se entra. */
export interface PiezasInvitar {
  abiertas: ConversacionesAbiertas;
  permiso: PermisoDeInvitar;
  entradas: EntradasAConversacion;
}

/** Invitar a conversar, pedir unirse a una conversación y contestar a lo uno y a lo otro. Lo que no se puede, lanza ConversacionError. */
export class InvitacionesAConversar {
  constructor(private readonly piezas: PiezasInvitar) {}

  private get pendientes() {
    return this.piezas.abiertas.invitaciones;
  }

  /** Invita a alguien a conversar (a una nueva o a la propia). */
  invitar(yoId: string, otroId: string): Invitacion {
    const { yo, otro } = this.piezas.permiso.paraInvitar(yoId, otroId);
    const cogida = this.cogerLaSuya(yo.id, otro.id);
    if (cogida) return cogida;
    if (this.pendientes.invitado(yo.id, otro.id)) throw new ConversacionError(`Ya has invitado a ${otro.nombre}.`);
    return this.pendientes.apuntar({ de: yo.id, para: otro.id });
  }

  /**
   * Recíproca: si el otro ya me había invitado a mí (invitación directa, no petición),
   * invitarle es lo mismo que coger su llamada: acepto la suya y conversamos. Salvo que
   * yo ya esté en una conversación (entonces vale la invitación normal, para que entre
   * él) o que por alguna regla de borde no se pueda conectar ahora: null.
   */
  private cogerLaSuya(yoId: string, otroId: string): Invitacion | null {
    const suya = this.pendientes.directa(otroId, yoId);
    if (!suya || this.piezas.abiertas.esMiembro(yoId)) return null;
    const copia = { ...suya };
    return intentar(() => this.responder(yoId, suya.id, true)) ? copia : null;
  }

  /** Pide unirse a la conversación en la que está otro. */
  pedirUnirse(yoId: string, otroId: string): Invitacion {
    const { yo, otro, suya } = this.piezas.permiso.paraPedirUnirse(yoId, otroId);
    return this.pendientes.apuntar({ de: yo.id, para: otro.id, conversacion: suya.id });
  }

  /**
   * Acepta (o rechaza) una invitación o una petición. Al aceptar, entra en la
   * conversación de quien invitó o, si no estaba en ninguna, empiezan una los dos.
   */
  responder(yoId: string, invitacionId: string, aceptar: boolean): void {
    const invitacion = this.pendientes.recibida(yoId, invitacionId);
    if (!invitacion.conversacion && aceptar) this.piezas.permiso.paraAceptar(yoId);
    this.pendientes.retirar(invitacionId);
    if (!aceptar) return;
    if (invitacion.conversacion) this.piezas.entradas.unir(invitacion.de, invitacion.conversacion);
    else this.aceptar(invitacion.de, yoId);
  }

  /** Aceptada la invitación, se juntan. Se vuelve a comprobar: puede haber cambiado algo desde que se invitó. */
  private aceptar(anfitrionId: string, invitadoId: string): void {
    const { yo: anfitrion, otro: invitado } = this.piezas.permiso.paraInvitar(anfitrionId, invitadoId);
    this.piezas.entradas.juntar(anfitrion.id, invitado.id);
  }

  /** Quien invitó la retira. */
  cancelar(yoId: string, invitacionId: string): void {
    this.pendientes.retirar(invitacionId, yoId);
  }
}
