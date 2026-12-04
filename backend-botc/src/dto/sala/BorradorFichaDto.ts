import type { BorradorRecordatorioDto } from './BorradorRecordatorioDto';

/** Una ficha del grimorio que se envía, tal cual se pide (lo que no es del tipo que toca, como si no estuviera). */
export interface BorradorFichaDto {
  jugadorId?: string;
  personaje?: string | null;
  alineamiento?: string;
  muerto?: boolean;
  recordatorios?: readonly BorradorRecordatorioDto[];
}
