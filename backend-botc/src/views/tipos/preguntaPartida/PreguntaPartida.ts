import type { QuienPregunta } from './QuienPregunta';

/** Lo que cabe en una pregunta libre. */
export const MAX_PREGUNTA_LIBRE = 300;

/**
 * Las preguntas que se pueden montar. Cuentan todos los jugadores, vivos o muertos
 * (y los libres, que también son jugadores); las sillas se cuentan desde la 1, la
 * de las 12, en el sentido de las agujas del reloj.
 */
export type PreguntaPartida =
  /** ¿Está el Alcalde en juego? ¿Hay algún forastero en juego? */
  | { tipo: 'enJuego'; quien: QuienPregunta }
  /** ¿Es Paco o Marta el demonio? (`todos`: ¿Son Paco y Marta malvados?) */
  | { tipo: 'es'; jugadores: string[]; todos: boolean; quien: QuienPregunta }
  /** ¿Empieza por «P» el nombre del demonio? */
  | { tipo: 'inicial'; quien: QuienPregunta; letra: string }
  /** ¿Se sienta el demonio en una silla par? */
  | { tipo: 'silla'; quien: QuienPregunta; par: boolean }
  /** ¿Se sienta el demonio entre Paco y Pepe (los dos incluidos)? */
  | { tipo: 'entre'; quien: QuienPregunta; desde: string; hasta: string }
  /** ¿Ha elegido algún bueno a Pepe anoche (o alguna noche)? */
  | { tipo: 'eligio'; quien: QuienPregunta; a: string; cuando: 'anoche' | 'algunaNoche' };
