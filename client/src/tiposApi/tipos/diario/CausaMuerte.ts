/**
 * Por qué muere alguien: lo ejecuta la plaza, lo expulsa (un viajero), lo mata el
 * narrador a mano o lo mata una habilidad (el id del personaje: el demonio, el
 * Exterminador…).
 */
export type CausaMuerte = 'ejecucion' | 'expulsion' | 'narrador' | (string & {});
