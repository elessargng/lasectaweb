import type { Alineamiento } from './alineamiento';
import type { Azar } from './azar';
import type { CambioSinHecho } from './Historia';

/**
 * La partida: su fase, el reparto, el registro de votaciones y los señalamientos.
 */

/** Tras una ejecución, la partida parece acabada: gana un bando, o quedan dos vivos (ver Ejecuciones.ejecutar). */
export type FinPropuesto = Alineamiento | 'dosVivos';

/** Lo que la partida necesita saber de fuera de la sala. */
export interface EntornoPartida {
  /** Hay un narrador virtual llevando la partida (él decide cuándo anochece tras ejecutar). */
  hayNarradorVirtual(): boolean;
  /** El azar de la partida: el reparto, la bolsa al azar y las reglas que sortean. */
  azar: Azar;
  /** El guardarraíl del diario (ver Historia); si no se dice, un cambio sin apuntar falla. */
  cambioSinHecho?: CambioSinHecho;
}

/** Los límites de un señalamiento: segundos de la cuenta atrás (10 por defecto) y largo del mensaje. */
export const SALA_SENALAMIENTO = { minSegundos: 3, maxSegundos: 120, defectoSegundos: 10, mensajeMax: 120 };

/**
 * Cuántos personajes de cada tipo tiene la partida: se cuentan los asientos,
 * se quitan los que llevan un viajero y se mira la tabla (ver repartoPara).
 */
export interface Distribucion {
  /** Asientos que no llevan viajero. */
  jugadores: number;
  /** De ellos, los que no están muertos (con sudario). */
  jugadoresVivos: number;
  viajeros: number;
  viajerosVivos: number;
  /** null si hay menos de 5 jugadores (no hay reparto). */
  aldeanos: number | null;
  forasteros: number | null;
  esbirros: number | null;
  demonios: number | null;
}

/** Una nominación del día y, si se votó, su votación, para el registro del narrador. */
export interface RegistroVotacion {
  /** Cuándo se nominó (ms). */
  hora: number;
  /** El día de la partida en que se nominó. */
  dia: number;
  /** «Ana» o, si el asiento está libre, «asiento 1». */
  nomina: string;
  nominado: string;
  /** Los asientos que nominan y que son nominados (no los hay en las partidas guardadas antes). */
  nominaAsiento?: string;
  nominadoAsiento?: string;
  /** Era la expulsión de un viajero (ver la nominación), no una nominación. */
  expulsion?: boolean;
  /** Nombres de quienes votaron, en el orden en que votaron; null si no se llegó a votar. */
  votantes: string[] | null;
  votos: number | null;
}

/**
 * En qué momento está la partida: la preparación y, después, noche 1, día 1,
 * noche 2, día 2… (lo cambia el narrador).
 */
export interface Fase {
  momento: 'preparacion' | 'noche' | 'dia';
  /** Número de la noche o del día (0 en la preparación). */
  numero: number;
  /** Veces que se ha limpiado el grimorio (para avisarlo una vez, sin avisar de cada ficha). */
  reinicios: number;
}

export type TurnoNominacion = 'acusacion' | 'defensa' | 'votacion';
