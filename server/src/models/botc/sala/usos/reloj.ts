import type { RelojSala } from '../../partida/RelojSala';
import type { Permiso } from './permiso';

/** Lo que se puede hacer con el gong y el reloj (son también los nombres que recibe el cliente para pintar sus botones). */
export const USOS_RELOJ = ['reloj:sonarGong', 'reloj:poner', 'reloj:terminar', 'reloj:quitar'] as const;
export type UsoReloj = (typeof USOS_RELOJ)[number];

/** Solo un narrador (si no, `noPuede`) y, si se pide, con un reloj que terminar o quitar. */
export const delNarrador =
  (noPuede: string, hayReloj?: (reloj: RelojSala) => boolean): Permiso =>
  ({ partida }, yo) => {
    if (yo.rol !== 'narrador') return noPuede;
    return !hayReloj || hayReloj(partida.reloj) ? null : 'No hay ningún reloj en marcha.';
  };

/** Quién puede hacer cada cosa con el gong y el reloj y, si no, por qué. */
export const PERMISOS: Record<UsoReloj, Permiso> = {
  'reloj:sonarGong': delNarrador('Solo un narrador puede sonar el gong.'),
  'reloj:poner': delNarrador('Solo un narrador puede poner el reloj.'),
  'reloj:terminar': delNarrador('Solo un narrador puede terminar el reloj.', (reloj) => reloj.relojEnMarcha()),
  'reloj:quitar': delNarrador('Solo un narrador puede quitar el reloj.', (reloj) => !!reloj.reloj()),
};
