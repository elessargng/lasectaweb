import type { CodiceRuleDto } from './CodiceRuleDto';
import type { CodiceVersionDto } from './CodiceVersionDto';

/** Norma con su histórico completo, para la vista de detalle. */
export interface RuleWithHistoryDto extends CodiceRuleDto {
  sectionNumber: number;
  sectionTitle: string;
  versions: Array<
    CodiceVersionDto & {
      /** Datos de la votación, si esta versión vino de una. */
      proposalTitle?: string;
      proposalClosedAt?: Date;
      proposalFinalHash?: string;
    }
  >;
}
