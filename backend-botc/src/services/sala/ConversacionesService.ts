import { ConversacionError, type Conversaciones } from '../../models/sala/Conversaciones';
import type { SalaCompartida } from './SalaCompartida';
import type { ResultadoUso } from './UsosSala';

/**
 * Los casos de uso de las conversaciones privadas de la sala (las reglas, en
 * models/sala/Conversaciones): invitar, responder a una invitación, retirarla,
 * entrar, escuchar una (visitantes) y salir. Si sale bien, la sala se manda a todos.
 */
export class ConversacionesService {
  constructor(private readonly sala: Pick<SalaCompartida, 'juego' | 'conversaciones' | 'difusion'>) {}

  /** El participante de una sesión (su id), o null si ya no está en la sala. */
  quienEs(clave: string): string | null {
    return this.sala.juego.sala.participantes.participanteDe(clave)?.id ?? null;
  }

  invitar(yoId: string, con: string): ResultadoUso {
    return this.conversar((c) => void c.invitar(yoId, con));
  }

  pedirUnirse(yoId: string, con: string): ResultadoUso {
    return this.conversar((c) => void c.pedirUnirse(yoId, con));
  }

  responderInvitacion(yoId: string, invitacion: string, aceptar: boolean): ResultadoUso {
    return this.conversar((c) => c.responder(yoId, invitacion, aceptar));
  }

  cancelarInvitacion(yoId: string, invitacion: string): ResultadoUso {
    return this.conversar((c) => c.cancelar(yoId, invitacion));
  }

  entrar(yoId: string, conversacion: string): ResultadoUso {
    return this.conversar((c) => c.entrar(yoId, conversacion));
  }

  escuchar(yoId: string, conversacion: string): ResultadoUso {
    return this.conversar((c) => c.escuchar(yoId, conversacion));
  }

  salir(yoId: string): ResultadoUso {
    return this.conversar((c) => c.salir(yoId));
  }

  /** Algo con las conversaciones privadas: si sale bien, se difunde la sala. */
  private conversar(hacer: (conversaciones: Conversaciones) => void): ResultadoUso {
    try {
      hacer(this.sala.conversaciones);
    } catch (e) {
      return { ok: false, error: e instanceof ConversacionError ? e.message : 'No se ha podido hacer.' };
    }
    this.sala.difusion.difundir();
    return { ok: true };
  }
}
