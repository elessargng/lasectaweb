import type { Permiso } from './permiso';

/** Lo que se puede hacer con los faroles (son también los nombres que recibe el cliente para pintar sus botones). */
export const USOS_FAROLES = ['faroles:preparar', 'faroles:poner', 'faroles:usar', 'faroles:copiar'] as const;
export type UsoFaroles = (typeof USOS_FAROLES)[number];

/** Un jugador sentado, con un guion elegido (si no, `noPuede`). */
export const sentado =
  (noPuede: string): Permiso =>
  ({ partida }, yo) =>
    yo.rol === 'jugador' && partida.jugadorDe(yo.id) && partida.guion.actual() ? null : noPuede;

/** Quién puede hacer cada cosa con los faroles y, si no, por qué. */
export const PERMISOS: Record<UsoFaroles, Permiso> = {
  'faroles:preparar': ({ partida }, yo) => {
    if (yo.rol !== 'narrador') return 'Solo un narrador prepara los faroles.';
    return partida.guion.actual() ? null : 'Antes hay que elegir un guion.';
  },
  'faroles:poner': sentado('Solo un jugador sentado se pone faroles.'),
  'faroles:usar': sentado('Solo un jugador sentado usa faroles.'),
  'faroles:copiar': ({ partida }, yo) =>
    yo.rol === 'jugador' && partida.despertares.asientoDespiertoDe(yo.id) ? null : 'No tienes ningún despertar abierto.',
};
