import type { VoteChoice } from '../../../models/web/plaza/plaza';

/** Un voto por emitir, ya comprobado. */
export interface NuevoVotoDto {
  proposalId: string;
  userId: string;
  choice: VoteChoice;
  /** Sustituye a un voto anulado de la misma persona. */
  isRevote: boolean;
  /** El sello que ha generado su navegador. */
  seal: string;
}
