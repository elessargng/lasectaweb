export const TARJETAS_DESPERTAR = [
  'habilidad', 'eleccion', 'noEnJuego', 'demonio', 'esbirros', 'tuEres', 'esteJugadorEs', 'teHaElegido',
] as const;

export type TarjetaDespertar = (typeof TARJETAS_DESPERTAR)[number];
