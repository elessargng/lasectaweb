import type { Alineamiento } from '../../models/partida/alineamiento';

export interface RevelacionDto {
  ganador: Alineamiento;
  /** Lo que ha pasado (ids de CAUSAS_FIN_PARTIDA, de personajes en juego), por orden. */
  causas: string[];
  /** Asientos cuya ficha ya se ha revelado, en orden. */
  reveladas: string[];
  /** Están todas reveladas. */
  terminada: boolean;
}
