import type { Conversacion } from '../conversaciones';
import type { Partida } from '../partida/Partida';
import type { SalaDeJuego } from '../SalaDeJuego';
import { ConversacionError } from './ConversacionError';
import type { ConversacionesAbiertas } from './ConversacionesAbiertas';
import type { Participante } from './Participantes';
import { conversa, lanzar, quien } from './PermisoDeConversar';
import type { Sala } from './Sala';

/** Fuera del rato de los privados que da el narrador virtual. */
const PRIVADOS_CERRADOS = 'Ahora no es el momento de los privados.';

/** Por qué esos dos no pueden conversar entre ellos, sea cuando sea; o null. */
function noConversan(yo: Participante, otro: Participante): string | null {
  if (yo.id === otro.id) return 'No puedes conversar contigo mismo.';
  if (!conversa(yo)) return 'Solo los jugadores y los narradores invitan a conversar.';
  return conversa(otro) ? null : `${otro.nombre} no está jugando: no puede conversar en privado.`;
}

/** Quién puede invitar a quién a conversar, o pedirle unirse a la suya (ver Conversaciones). Lo que no se puede, lanza ConversacionError. */
export class PermisoDeInvitar {
  private readonly sala: Sala;
  private readonly partida: Partida;

  constructor(
    juego: SalaDeJuego,
    private readonly abiertas: ConversacionesAbiertas,
  ) {
    this.sala = juego.sala;
    this.partida = juego.partida;
  }

  /** Si `yo` puede invitar a `otro` ahora (o, al aceptar, si sigue pudiendo). */
  paraInvitar(yoId: string, otroId: string): { yo: Participante; otro: Participante } {
    const { yo, otro } = this.quienes(yoId, otroId, 'Quien invitaba ya no está en la sala.');
    lanzar(noConversan(yo, otro) ?? this.cerrados());
    const soloAlNarrador = this.esNoche() && yo.rol !== 'narrador' && otro.rol !== 'narrador';
    lanzar(soloAlNarrador && 'De noche solo puedes invitar a conversar al narrador.');
    this.sinChocar(yo, otro);
    return { yo, otro };
  }

  /** Si `yo` puede pedir unirse a la conversación en la que habla `otro`: los dos y la conversación. */
  paraPedirUnirse(yoId: string, otroId: string): { yo: Participante; otro: Participante; suya: Conversacion } {
    const { yo, otro } = this.quienes(yoId, otroId, 'Ya no estás en la sala.');
    lanzar((!conversa(yo) && 'Solo los jugadores y los narradores conversan en privado.') || this.cerrados());
    lanzar(this.esNoche() && yo.rol !== 'narrador' && 'De noche solo el narrador puede unirse a una conversación.');
    const suya = this.abiertas.deMiembro(otro.id);
    if (!suya) throw new ConversacionError(`${otro.nombre} ya no está en una conversación.`);
    this.puedeUnirse(yo, suya);
    return { yo, otro, suya };
  }

  /** Para aceptar una invitación hay que salir antes de la propia (el narrador no: sale solo al aceptar). */
  paraAceptar(yoId: string): void {
    lanzar(this.abiertas.esMiembro(yoId) && this.sala.participantes.buscar(yoId)?.rol !== 'narrador' && 'Sal de tu conversación para aceptar otra.');
  }

  private quienes(yoId: string, otroId: string, faltoYo: string): { yo: Participante; otro: Participante } {
    return { yo: quien(this.sala, yoId, faltoYo), otro: quien(this.sala, otroId, 'Esa persona ya no está en la sala.') };
  }

  private cerrados(): string | null {
    return this.partida.configuracion.privadosPermitidos() ? null : PRIVADOS_CERRADOS;
  }

  private esNoche(): boolean {
    return this.partida.fases.actual().momento === 'noche';
  }

  /** `otro` no está ya en una conversación que le impida entrar en la de `yo`. */
  private sinChocar(yo: Participante, otro: Participante): void {
    // La mía, si hablo en ella (si solo la escucho, la dejo al empezar otra)
    const mia = this.abiertas.deMiembro(yo.id);
    // Con la Institutriz, el jugador invitado tiene que ser vecino de los jugadores con los que hablará
    if (otro.rol === 'jugador') this.comprobarVecinos(otro.id, mia ? mia.miembros : [yo.id]);
    const suya = this.abiertas.deParticipante(otro.id);
    lanzar(!!mia && suya === mia && `${otro.nombre} ya está en la conversación.`);
    // Al narrador se le llama aunque converse con otros: al aceptar, deja la suya
    lanzar(suya?.miembros.includes(otro.id) && otro.rol !== 'narrador' && `${otro.nombre} ya está en otra conversación.`);
  }

  private puedeUnirse(yo: Participante, suya: Conversacion): void {
    lanzar(suya.miembros.includes(yo.id) && 'Ya estás en esa conversación.');
    if (yo.rol === 'jugador') this.comprobarVecinos(yo.id, suya.miembros);
    lanzar(this.abiertas.invitaciones.pedida(yo.id, suya.id) && 'Ya has pedido unirte a esa conversación.');
  }

  /**
   * Con la Institutriz viva: el jugador `quien` tiene que ser vecino de todos los
   * jugadores de `con` (los narradores no cuentan).
   */
  private comprobarVecinos(quien: string, con: string[]): void {
    if (!this.partida.reglas.voto.soloVecinos()) return;
    const jugadores = con.filter((id) => id !== quien && this.sala.participantes.buscar(id)?.rol === 'jugador');
    const lejos = jugadores.some((id) => !this.sala.plaza.sonVecinos(quien, id));
    lanzar(lejos && 'Con la Institutriz en juego, solo se puede conversar en privado con los vecinos de asiento.');
  }
}
