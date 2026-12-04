/** Los límites de un señalamiento: segundos de la cuenta atrás (10 por defecto) y largo del mensaje. */
export const SALA_SENALAMIENTO = { minSegundos: 3, maxSegundos: 120, defectoSegundos: 10, mensajeMax: 120 };

/**
 * Un señalamiento: el narrador pide que unos jugadores señalen a otros (con un
 * mensaje). Mientras dura la cuenta atrás cada uno elige (y puede cambiar);
 * al acabar se congela. De día lo ven todos; de noche, solo los que señalan
 * (despiertos) y quien ve el grimorio. Lo quita el narrador.
 */
export interface SenalamientoDto {
  id: string;
  /** 'normal', o el de Lil' Monsta: los esbirros eligen quién lo cuida, sin cuenta atrás. */
  tipo: 'normal' | 'lilmonsta';
  /** Lo que se pide, en grande (puede ir vacío). */
  mensaje: string;
  /** Los asientos que señalan y los que se pueden señalar (ids; si no se eligió ninguno, todos). */
  senaladores: string[];
  objetivos: string[];
  /** De día: lo ven todos (y suena la cuenta atrás). */
  publico: boolean;
  /** Cuándo empezó y cuándo acaba la cuenta atrás (ms, reloj del servidor); fin null: sin cuenta atrás. */
  inicio: number;
  fin: number | null;
  /** Ya no se puede señalar: acabó la cuenta atrás o (Lil' Monsta) todos coinciden. */
  congelado: boolean;
  /** A quién señala cada asiento (asiento que señala → asiento señalado). */
  senales: Record<string, string>;
}
