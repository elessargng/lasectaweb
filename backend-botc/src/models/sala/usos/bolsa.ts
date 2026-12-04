import type { Permiso } from './permiso';

/** Llenada al azar: lo que ha salido y no va (con el tipo que falta) y los tipos de los que el guion no tiene bastantes. */
export type ResultadoBolsaAlAzar =
  | { ok: true; fuera: { personaje: string; falta: string }[]; escasos: string[] }
  | { ok: false; error: string };

/** Lo que se puede hacer con la bolsa (son también los nombres que recibe el cliente para pintar sus botones). */
export const USOS_BOLSA = ['bolsa:meter', 'bolsa:cantidad', 'bolsa:vaciar', 'bolsa:llenarAlAzar', 'bolsa:aceptarReparto'] as const;
export type UsoBolsa = (typeof USOS_BOLSA)[number] | 'bolsa:llenar';

export const SOLO_NARRADOR = 'Solo un narrador puede preparar la bolsa.';

/** Un narrador, con un guion elegido. */
export const conGuion: Permiso = ({ partida }, yo) => {
  if (yo.rol !== 'narrador') return SOLO_NARRADOR;
  return partida.guion.actual() ? null : 'Antes hay que elegir un guion.';
};

/** Quién puede hacer cada cosa con la bolsa y, si no, por qué. */
export const PERMISOS: Record<UsoBolsa, Permiso> = {
  'bolsa:meter': conGuion,
  'bolsa:cantidad': conGuion,
  'bolsa:vaciar': (_juego, yo) => (yo.rol === 'narrador' ? null : SOLO_NARRADOR),
  'bolsa:llenarAlAzar': conGuion,
  'bolsa:llenar': conGuion,
  'bolsa:aceptarReparto': (_juego, yo) => (yo.rol === 'narrador' ? null : 'Solo un narrador da por bueno el reparto.'),
};
