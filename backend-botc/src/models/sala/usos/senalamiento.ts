import type { Permiso } from './permiso';

/** Lo que se puede hacer con los señalamientos (son también los nombres que recibe el cliente para pintar sus botones). */
export const USOS_SENALAMIENTO = ['senalamiento:empezar', 'senalamiento:lilmonsta', 'senalamiento:terminar', 'senalamiento:senalar'] as const;
export type UsoSenalamiento = (typeof USOS_SENALAMIENTO)[number];

/** Lo que pide el narrador al empezar un señalamiento (listas vacías: todos; segundos null: sin cuenta atrás). */
export interface PeticionSenalamiento {
  mensaje: string;
  segundos: number | null;
  senaladores: readonly string[];
  objetivos: readonly string[];
}

/** Quién puede hacer cada cosa con los señalamientos y, si no, por qué. */
export const PERMISOS: Record<UsoSenalamiento, Permiso> = {
  'senalamiento:empezar': ({ partida }, yo) => {
    if (yo.rol !== 'narrador') return 'Solo un narrador puede pedir que se señale.';
    return partida.plaza().length > 0 ? null : 'La plaza no tiene asientos.';
  },
  'senalamiento:lilmonsta': ({ partida }, yo) => {
    if (yo.rol !== 'narrador') return "Solo un narrador puede empezar Lil' Monsta.";
    return partida.lilMonsta.esbirros() ? null : "Lil' Monsta se empieza de noche, sin demonio en la plaza y con un esbirro de más.";
  },
  'senalamiento:terminar': ({ partida }, yo) => {
    if (yo.rol !== 'narrador') return 'Solo un narrador puede terminar el señalamiento.';
    return partida.senalamientos.senalamiento() ? null : 'No hay ningún señalamiento.';
  },
  // El jugador de un asiento que señala, mientras no se congele
  'senalamiento:senalar': ({ partida }, yo) => {
    const s = partida.senalamientos.senalamiento();
    const jugador = partida.jugadorDe(yo.id);
    return yo.rol === 'jugador' && s && !s.congelado && jugador && s.senaladores.includes(jugador.id) ? null : 'No te toca señalar.';
  },
};
