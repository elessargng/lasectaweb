import type { Permiso } from './permiso';

/** Lo que se puede hacer al revelar el grimorio (son también los nombres que recibe el cliente para pintar sus botones). */
export const USOS_REVELACION = ['revelacion:empezar', 'revelacion:revelarFicha', 'revelacion:terminar'] as const;
export type UsoRevelacion = (typeof USOS_REVELACION)[number];

/** Un narrador, con el grimorio revelándose. */
export const revelando: Permiso = ({ partida }, yo) => {
  const revelacion = partida.revelacion.revelacion();
  return yo.rol === 'narrador' && revelacion && !revelacion.terminada ? null : 'No se está revelando el grimorio.';
};

/** Quién puede hacer cada cosa al revelar el grimorio y, si no, por qué. */
export const PERMISOS: Record<UsoRevelacion, Permiso> = {
  'revelacion:empezar': ({ partida }, yo) => {
    if (yo.rol !== 'narrador') return 'Solo un narrador puede revelar el grimorio.';
    if (partida.revelacion.revelacion()) return 'Ya se está revelando el grimorio.';
    return partida.plaza().length > 0 ? null : 'La plaza no tiene asientos.';
  },
  'revelacion:revelarFicha': revelando,
  'revelacion:terminar': revelando,
};
