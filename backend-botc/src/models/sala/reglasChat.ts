import type { Participante } from './Participantes';
import type { SalaDeJuego } from '../SalaDeJuego';
import type { Susurro } from '../chat';
import { CANAL_GENERAL, CANAL_VISITANTES, participantesDePrivado } from '../canalesChat';

/**
 * Las reglas de los mensajes de la sala: quién lee cada canal y a quién puede
 * escribir cada uno.
 *
 * - General: jugadores y narradores. Visitantes: visitantes y narradores.
 * - Privados: con un narrador, siempre (en los dos sentidos). Entre jugadores,
 *   según la sala: ninguno, solo con sus vecinos (el más cercano sentado a cada
 *   lado, Sala.sonVecinos) o con todos. Los visitantes no escriben en privado a
 *   los jugadores.
 * - Los narradores y los visitantes con el grimorio leen también los privados
 *   entre jugadores (no los de un narrador con alguien): les llegan como a
 *   ellos, pero no escriben en ellos.
 */

/** Si alguien puede leer (y escribir en) un canal. */
export function puedeLeer({ sala, partida }: SalaDeJuego, yo: Participante, canal: string): boolean {
  if (canal === CANAL_GENERAL) return yo.rol === 'jugador' || yo.rol === 'narrador';
  if (canal === CANAL_VISITANTES) return yo.rol === 'visitante' || yo.rol === 'narrador';
  const participantes = participantesDePrivado(canal);
  if (!participantes) return false;
  if (participantes.includes(yo.id)) return true;
  const leeAjenos = yo.rol === 'narrador' || (yo.rol === 'visitante' && partida.acceso.de(yo.id) === 'concedido');
  return leeAjenos && participantes.every((id) => sala.participantes.buscar(id)?.rol !== 'narrador');
}

/** Los privados entre jugadores, como están: con la Institutriz viva, «todos» se queda en los vecinos. */
function modoMensajes({ partida }: SalaDeJuego) {
  const modo = partida.configuracion.actual().mensajes;
  return modo === 'todos' && partida.reglas.voto.soloVecinos() ? 'vecinos' : modo;
}

/** Si `yo` puede escribir en privado a `otro`. */
export function puedeEscribirA(juego: SalaDeJuego, yo: Participante, otro: Participante): boolean {
  if (yo.id === otro.id) return false;
  if (yo.rol === 'narrador' || otro.rol === 'narrador') return true;
  if (yo.rol !== 'jugador' || otro.rol !== 'jugador') return false;
  const modo = modoMensajes(juego);
  if (modo === 'todos') return true;
  if (modo === 'vecinos') return juego.sala.plaza.sonVecinos(yo.id, otro.id);
  return false;
}

/** Por qué no puede escribirle (para el mensaje de error). */
export function porQueNoPuedeEscribir(juego: SalaDeJuego, yo: Participante, otro: Participante): string {
  if (yo.id === otro.id) return 'No puedes escribirte a ti mismo.';
  if (yo.rol !== 'jugador' || otro.rol !== 'jugador') return 'Solo puedes escribir en privado a los narradores.';
  if (juego.partida.configuracion.actual().mensajes === 'todos' && juego.partida.reglas.voto.soloVecinos()) {
    return 'Con la Institutriz en juego, solo se escribe en privado con los vecinos.';
  }
  return modoMensajes(juego) === 'vecinos'
    ? 'En esta sala solo se escribe en privado con los vecinos.'
    : 'En esta sala no se escriben mensajes privados.';
}

/** Entre dos jugadores sentados, las ondas del susurro (más intensas cuanto más largo). */
export function susurroEntre({ partida }: SalaDeJuego, yo: Participante, otro: Participante, texto: string): Susurro | null {
  if (yo.rol !== 'jugador' || otro.rol !== 'jugador') return null;
  const plaza = partida.plaza();
  const desde = plaza.find((a) => a.participanteId === yo.id)?.id;
  const hasta = plaza.find((a) => a.participanteId === otro.id)?.id;
  if (!desde || !hasta) return null;
  return { desde, hasta, intensidad: texto.length < 40 ? 1 : texto.length < 140 ? 2 : 3 };
}
