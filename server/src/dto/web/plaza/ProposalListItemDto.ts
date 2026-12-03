import type { TargetAction } from '../../../models/web/codice/codice';
import type { ProposalDto } from './ProposalDto';

/** Una propuesta en el listado de La Plaza. */
export interface ProposalListItemDto extends ProposalDto {
  authorUsername: string;
  commentCount: number;
  /** Qué hace con el Códice, para distinguirlo en el listado. */
  targetAction?: TargetAction;
  targetReference?: string;
}
