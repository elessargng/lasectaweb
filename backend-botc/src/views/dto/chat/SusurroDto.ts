/**
 * Un mensaje privado entre dos jugadores sentados: todos ven que se han dicho
 * algo (unas ondas de un asiento al otro), no qué. La intensidad crece con el largo.
 */
export interface SusurroDto {
  /** Asientos de quien escribe y de quien lo recibe. */
  desde: string;
  hasta: string;
  intensidad: 1 | 2 | 3;
}
