/**
 * La votación de una nominación: la aguja del nominado recorre las fichas en el
 * sentido de las agujas del reloj, del asiento siguiente al nominado hasta él.
 */
export interface VotacionDto {
  /** Los asientos en el orden en que vota cada uno (el último, el nominado). */
  orden: string[];
  /** Cuántas fichas ha recorrido ya la aguja. */
  paso: number;
  /** Por asiento ya recorrido: los votos acumulados si votó, o null si no. */
  resultados: Record<string, number | null>;
  votos: number;
  terminada: boolean;
  /**
   * Lo que valió el voto de cada asiento que votó, si no fue 1: las dos manos de la
   * Banshee (×2), el Burócrata (×3), el Ladrón (en negativo), y combinados.
   */
  valores?: Record<string, number>;
}
