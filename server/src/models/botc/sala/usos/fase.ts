import type { Permiso } from './permiso';

/** Lo que se puede hacer con las fases (son también los nombres que recibe el cliente para pintar sus botones). */
export const USOS_FASE = ['fase:noche', 'fase:amanecer', 'fase:volverAtras', 'fase:deshacer', 'fase:limpiarGrimorio'] as const;
export type UsoFase = (typeof USOS_FASE)[number];

/** Quién puede hacer cada cosa con las fases y, si no, por qué. */
export const PERMISOS: Record<UsoFase, Permiso> = {
  'fase:noche': ({ partida }, yo) => {
    if (yo.rol !== 'narrador') return 'Solo un narrador puede hacer que anochezca.';
    return partida.fases.actual().momento !== 'noche' ? null : 'Ya es de noche.';
  },
  'fase:amanecer': ({ partida }, yo) => {
    if (yo.rol !== 'narrador') return 'Solo un narrador puede hacer que amanezca.';
    return partida.fases.actual().momento === 'noche' ? null : 'Solo amanece de noche.';
  },
  'fase:volverAtras': ({ partida }, yo) => {
    if (yo.rol !== 'narrador') return 'Solo un narrador puede volver atrás.';
    return partida.historia.puedeVolverDeFase() ? null : 'No hay ningún cambio de fase al que volver.';
  },
  'fase:deshacer': ({ partida }, yo) => {
    if (yo.rol !== 'narrador') return 'Solo un narrador puede deshacer.';
    return partida.historia.ultimo() ? null : 'No hay nada que deshacer.';
  },
  'fase:limpiarGrimorio': (_juego, yo) => (yo.rol === 'narrador' ? null : 'Solo un narrador puede limpiar el grimorio.'),
};
