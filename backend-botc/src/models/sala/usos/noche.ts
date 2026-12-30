import type { Participante } from '../Participantes';
import type { Permiso } from './permiso';

/** Lo que se puede hacer de noche (son también los nombres que recibe el cliente para pintar sus botones). */
export const USOS_NOCHE = [
  'noche:despertar',
  'noche:enviar',
  'noche:despertarHabilidad',
  'noche:resolverHabilidad',
  'noche:nuevoImp',
  'noche:recordatorio',
] as const;
export type UsoNoche = (typeof USOS_NOCHE)[number];

/** Un narrador, de noche. */
export const deNoche: Permiso = ({ partida }, yo) => {
  if (yo.rol !== 'narrador') return 'Solo un narrador puede despertar a alguien.';
  return partida.fases.actual().momento === 'noche' ? null : 'Solo se despierta a alguien de noche.';
};

/** Quién puede hacer cada cosa de noche y, si no, por qué. */
export const PERMISOS: Record<UsoNoche, Permiso> = {
  // De día, solo el narrador virtual con el Violinista (el demonio elige en secreto)
  'noche:despertar': (juego, yo) => (yo.rol === 'narrador' && juego.narrador.actual()?.etapa === 'violinista' ? null : deNoche(juego, yo)),
  // El narrador, a cualquier despertar abierto; el jugador, en el suyo
  'noche:enviar': ({ partida }, yo) => {
    const abierto =
      yo.rol === 'narrador' ? partida.despertares.despertares().length > 0 : yo.rol === 'jugador' && !!partida.despertares.asientoDespiertoDe(yo.id);
    return abierto ? null : 'No tienes ningún despertar abierto.';
  },
  'noche:despertarHabilidad': deNoche,
  'noche:resolverHabilidad': deNoche,
  'noche:nuevoImp': ({ partida }, yo) => {
    if (yo.rol !== 'narrador') return 'Solo un narrador elige al nuevo Imp.';
    return partida.guiado.nuevoImp() ? null : 'No hay que elegir un nuevo Imp.';
  },
  'noche:recordatorio': ({ partida }, yo) => {
    if (yo.rol !== 'narrador') return 'Solo un narrador puede cambiar los recordatorios.';
    return partida.guion.actual() ? null : 'Aún no hay guion.';
  },
};

/**
 * De parte de quién va un mensaje en un despertar (ver MensajesAlDespertar.enviar): el
 * narrador, a los de esos asientos; el jugador, al narrador en el suyo (los asientos no cuentan).
 */
export function remitenteDelDespertar(yo: Participante, jugadorIds: readonly string[]): { narrador: string[]; virtual: boolean } | { jugador: string } {
  return yo.rol === 'narrador' ? { narrador: [...jugadorIds], virtual: yo.persona.tipo === 'virtual' } : { jugador: yo.id };
}
