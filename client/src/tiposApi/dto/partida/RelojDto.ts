/**
 * El reloj del narrador: una cuenta atrás que ven todos, con su mensaje
 * («Conversaciones privadas»). Al acabar suena el gong. Cada cliente la calcula
 * con el reloj del servidor, así que el servidor no tiene que avisar al terminar.
 */
export interface RelojDto {
  /** Cuándo empezó y cuándo acaba (ms, reloj del servidor). */
  inicio: number;
  fin: number;
  /** El mensaje (puede ir vacío). */
  mensaje: string;
}
