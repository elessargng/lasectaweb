import type { Distribucion } from '../../../interfaces/botc/partida/Distribucion';

/**
 * El reparto, ya calculado con los personajes que cambian la bolsa (el Barón, el
 * Kazali…): con la bolsa (el diálogo de la bolsa) y con lo que se cuenta en el
 * recuadro del reparto.
 */
export interface RepartoDto {
  /** Con lo que hay en la bolsa: lo que toca de cada tipo y lo que no cuadra. */
  bolsa: { ajustado: Distribucion; problemas: string[] };
  /** Lo que hay en juego (si ya hay personajes en la plaza) o, si no, la bolsa. */
  cuenta: {
    donde: 'bolsa' | 'juego';
    /** Cuántos hay de cada tipo (townsfolk, outsider, minion, demon, traveller). */
    cuentas: Record<string, number>;
    ajustado: Distribucion;
    /** Lo que no cuadra («Forasteros: 2; deberían ser 0 o 1»), con el reparto completo. */
    problemas: string[];
    /** La firma del reparto, para darlo por bueno a mano («7:5/0/1/1»). */
    firma: string;
    /** Hay que avisar: en la preparación, no cuadra y no se ha dado por bueno. */
    aviso: boolean;
  };
}
