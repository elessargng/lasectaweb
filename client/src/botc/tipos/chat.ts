export interface MensajeChat {
  id: string;
  canal: string;
  /** id del participante que lo escribe. */
  autor: string;
  /** Su nombre al escribirlo (por si luego cambia o se va). */
  autorNombre: string;
  texto: string;
  /** Cuándo (ms). */
  hora: number;
}

/**
 * Un mensaje privado entre dos jugadores sentados: todos ven que se han dicho
 * algo (unas ondas de un asiento al otro), no qué. La intensidad crece con el largo.
 */
export interface Susurro {
  /** Asientos de quien escribe y de quien lo recibe. */
  desde: string;
  hasta: string;
  intensidad: 1 | 2 | 3;
}

/** Mensajes privados entre jugadores (lo fija el narrador): ninguno, solo con los vecinos de plaza, o con todos. */
export type MensajesPrivados = 'ninguno' | 'vecinos' | 'todos';
