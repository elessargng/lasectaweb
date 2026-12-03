import type { Fase } from '../../../interfaces/botc/partida/Fase';
import type { HechoDiario } from './HechoDiario';

/** Un hecho del diario, con cuándo pasó. */
export type EntradaDiario = HechoDiario & {
  fase: { momento: Fase['momento']; numero: number };
  /** ms */
  hora: number;
};
