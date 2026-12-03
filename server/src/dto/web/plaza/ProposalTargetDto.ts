import type { TargetAction } from '../../../models/web/codice/codice';

/** Lo que una propuesta pretende cambiar en el Códice. */
export interface ProposalTargetDto {
  targetRuleId?: string;
  targetAction?: TargetAction;
  proposedBody?: string;
  proposedBullets?: string[];
  proposedSectionId?: string;
  appliedAt?: Date;
}
