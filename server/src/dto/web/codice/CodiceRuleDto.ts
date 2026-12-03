import type { RuleKind } from '../../../models/web/codice/codice';

/** Una norma del Códice: identidad estable y numeración visible; su texto va en sus versiones. */
export interface CodiceRuleDto {
  id: string;
  sectionId: string;
  /** Numeración visible, por ejemplo '1.4'. Se mantiene entre versiones. */
  reference: string;
  kind: RuleKind;
  position: number;
  currentVersionId?: string;
  repealedAt?: Date;
  repealedByProposalId?: string;
  createdAt: Date;
}
