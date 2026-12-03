import type { ProposalKind, ProposalMode } from '../../../models/web/plaza/plaza';
import type { ProposalTargetDto } from './ProposalTargetDto';

/** Lo que pide quien convoca una votación. */
export interface ConvocatoriaDto {
  authorId: string;
  title: string;
  description: string;
  kind: ProposalKind;
  mode: ProposalMode;
  /** Qué cambia en el Códice, si cambia algo. */
  target?: ProposalTargetDto;
}
