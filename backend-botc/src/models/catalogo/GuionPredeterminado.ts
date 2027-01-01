/** Un guion por defecto que se puede elegir. */
export interface GuionPredeterminado {
  id: string;
  nombre: string;
  /** Sin autor (null), los de la casa: no se firman. */
  autor: string | null;
}
