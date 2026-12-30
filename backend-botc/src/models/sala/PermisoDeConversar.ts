import type { SalaDeJuego } from '../SalaDeJuego';
import { ConversacionError } from './ConversacionError';
import type { ConversacionesAbiertas } from './ConversacionesAbiertas';
import type { Participante } from './Participantes';
import type { Sala } from './Sala';

export const conversa = (p: Participante): boolean => p.rol === 'jugador' || p.rol === 'narrador';
export const escucha = (p: Participante): boolean => p.rol === 'visitante' || p.rol === 'narrador';

/** Si hay un error, lo lanza (para quien lo intenta). */
export function lanzar(error: string | null | false | undefined): void {
  if (error) throw new ConversacionError(error);
}

/** Ese participante de la sala; si ya no está, lanza ConversacionError con eso. */
export function quien(sala: Sala, id: string, falta: string): Participante {
  const p = sala.participantes.buscar(id);
  if (!p) throw new ConversacionError(falta);
  return p;
}

/** Quién puede estar en las conversaciones de la sala y entrar en ellas sin invitación (ver Conversaciones). Lo que no se puede, lanza ConversacionError. */
export class PermisoDeConversar {
  private readonly sala: Sala;

  constructor(
    juego: SalaDeJuego,
    private readonly abiertas: ConversacionesAbiertas,
  ) {
    this.sala = juego.sala;
  }

  /** Si sigue en la sala y cumple eso. */
  sigue(id: string, puede: (p: Participante) => boolean): boolean {
    const p = this.sala.participantes.buscar(id);
    return !!p && puede(p);
  }

  narra(id: string): boolean {
    return this.sigue(id, (p) => p.rol === 'narrador');
  }

  /** Solo un narrador entra sin invitación, y en una conversación que siga y en la que no esté. */
  paraEntrar(yoId: string, conversacionId: string): void {
    const yo = quien(this.sala, yoId, 'Ya no estás en la sala.');
    lanzar(yo.rol !== 'narrador' && 'Solo los narradores entran sin invitación.');
    lanzar(this.abiertas.buscar(conversacionId).miembros.includes(yoId) && 'Ya estás en esa conversación.');
  }

  /** Escuchan los visitantes y los narradores que no hablan en ninguna. */
  paraEscuchar(yoId: string): void {
    const yo = quien(this.sala, yoId, 'Ya no estás en la sala.');
    lanzar(!escucha(yo) && 'Solo los visitantes y los narradores escuchan las conversaciones.');
    lanzar(this.abiertas.esMiembro(yoId) && 'Sal de tu conversación para escuchar otra.');
  }

  /** Quien iba a entrar en una conversación tiene que seguir pudiendo conversar. */
  paraUnir(id: string): void {
    lanzar(!this.sigue(id, conversa) && 'Quien lo pedía ya no puede conversar.');
  }
}
