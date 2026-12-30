import type { EstadoJugador } from '../Jugador';
import type { InstantaneaPartida } from './MemoriaPartida';

/** Lo que se mira de una instantánea; `mismaVotacion`: antes y después sigue la misma votación. */
type Lee = (i: InstantaneaPartida, mismaVotacion: boolean) => unknown;

/** Lo que tiene que quedar apuntado si cambia, en el orden en que se mira. Los votos, mientras sigue la misma votación (empezarla o cerrarla no es votar). */
const VIGILADO: [string, Lee][] = [
  ['la fase', (i) => [i.fase.momento, i.fase.numero]],
  ['los mensajes de los despertares', (i) => i.despertares.reduce((n, h) => n + h.mensajes.length, 0)],
  ['los faroles', (i) => [i.faroles.delNarrador, i.faroles.deJugadores.map(([id, f]) => [id, f.faroles, f.enUso])]],
  ['los votos de la votación', (i, misma) => (misma ? i.nominaciones.enCurso?.votacion?.votos : null)],
  ['quién gana', (i) => i.revelacion && [i.revelacion.ganador, i.revelacion.causas]],
];

const huellaDeJugador = ([, j]: [string, EstadoJugador]) =>
  JSON.stringify([j.personaje, j.alineamiento, j.muerto || j.muertePendiente, j.votoGastado, j.recordatorios.map((r) => [r.personaje, r.indice, r.texto])]);

/** Algún jugador que estaba antes y sigue ha cambiado. */
function jugadorCambiado(antes: InstantaneaPartida, despues: InstantaneaPartida): boolean {
  const ahora = new Map(despues.grimorio.jugadores.map((e) => [e[0], huellaDeJugador(e)]));
  return antes.grimorio.jugadores.some((e) => ahora.has(e[0]) && ahora.get(e[0]) !== huellaDeJugador(e));
}

/**
 * El guardarraíl del diario (ver Historia): lo que tiene que quedar apuntado si
 * cambia (la fase; de cada jugador que estaba antes y sigue, su personaje,
 * alineamiento, vida, voto y recordatorios; los mensajes de los despertares; los
 * faroles; los votos de la votación; quién gana). Si algo de eso cambia sin que
 * se apunte nada, qué ha cambiado. Lo demás (notas, la noche guiada por dentro,
 * NPCs, bolsa, señalamiento…) no cuenta; quitar o añadir asientos es de la sala.
 */
export function cambioSinHecho(antes: InstantaneaPartida, despues: InstantaneaPartida): string | null {
  if (despues.registro > antes.registro) return null;
  const misma = !!(antes.nominaciones.enCurso?.votacion && despues.nominaciones.enCurso?.votacion);
  const distinto = ([, de]: [string, Lee]) => JSON.stringify(de(antes, misma)) !== JSON.stringify(de(despues, misma));
  const que = VIGILADO.find(distinto)?.[0];
  return que ?? (jugadorCambiado(antes, despues) ? 'un jugador' : null);
}
