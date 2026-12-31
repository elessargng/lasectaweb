import { EntradasSala } from './EntradasSala';
import { LlegadasSala } from './LlegadasSala';
import { ManosSala } from './ManosSala';
import { PapelesSala, type OyenteRol } from './PapelesSala';
import { esVirtual, type Participante } from './participante';
import { PerfilesSala } from './PerfilesSala';
import { usuarioDe } from './persona';
import { SalidasSala, type OyenteExpulsion } from './SalidasSala';
import { SolicitudesNarrador } from './SolicitudesNarrador';

export { limpiarNombreSala, SALA_AVATAR_INVITADO, SALA_AVATARES, SALA_GRACIA_MS, SALA_NOMBRE_MAX } from './participante';
export type { OyenteExpulsion, OyenteRol, Participante };

/**
 * Quién está en la sala: las conexiones, los papeles (narrador, jugador,
 * visitante) y las manos. No sabe de la plaza ni de la partida; por eso no
 * comprueba permisos.
 *
 * Cada navegador trae un id de cliente propio y secreto (la «clave»); así, si se
 * recarga la página o se corta la conexión un momento, vuelve con el mismo papel
 * en lugar de entrar de nuevo como visitante. La clave nunca se manda a los demás:
 * en la lista cada uno tiene otro id, público.

 *
 * Quién entra y quién sale, los papeles, las manos y los perfiles van cada uno en
 * su pieza (llegadas, salidas, papeles, manos, perfiles).
 */
export class Participantes {
  private readonly entradas = new EntradasSala();
  readonly llegadas = new LlegadasSala(this.entradas);
  readonly salidas = new SalidasSala(this.entradas);
  readonly papeles = new PapelesSala(this.entradas);
  readonly solicitudes = new SolicitudesNarrador(this.papeles);
  readonly manos = new ManosSala(this.entradas);
  readonly perfiles = new PerfilesSala(this.entradas);

  /**
   * Por lo que se reconoce a un participante si sale y vuelve a entrar: su cuenta
   * o, si es invitado, su navegador. Es secreto (lleva la clave): no se manda a nadie.
   * null si no está.
   */
  recuerdoDe(participanteId: string): string | null {
    return this.entradas.porId(participanteId)?.recuerdo ?? null;
  }

  /** El id de usuario de un participante con cuenta, o null (invitado, o ya no está). */
  cuentaDe(participanteId: string | null): string | null {
    const persona = participanteId ? this.buscar(participanteId)?.persona : undefined;
    return persona ? usuarioDe(persona) : null;
  }

  /** El participante de esta conexión, o undefined si ya no está. */
  participanteDe(clave: string): Participante | undefined {
    return this.entradas.de(clave)?.participante;
  }

  /** Un participante por su id público. */
  buscar(id: string): Participante | undefined {
    return this.entradas.participante(id);
  }

  /** Los que siguen en la sala, también los que esperan reconexión, por orden de llegada. */
  participantes(): Participante[] {
    return this.entradas.todas().map((e) => ({ ...e.participante, conectado: e.socketId !== null || esVirtual(e) }));
  }

  /** Conexiones activas con la clave y el id de participante de cada una. */
  conexiones(): { socketId: string; clave: string; id: string }[] {
    return this.entradas.conClave().flatMap(([clave, e]) => (e.socketId === null ? [] : [{ socketId: e.socketId, clave, id: e.participante.id }]));
  }
}
