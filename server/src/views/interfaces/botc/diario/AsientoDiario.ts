/**
 * Un asiento tal como estaba al apuntarlo: su número en la plaza y quien se sentaba
 * (null: libre); su id y la cuenta de quien se sentaba (no están en los diarios antiguos).
 */
export interface AsientoDiario {
  numero: number;
  nombre: string | null;
  id?: string;
  userId?: string | null;
}
