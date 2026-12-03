import type { CloseReason, ProposalKind, ProposalMode, ProposalStatus } from '../../../models/web/plaza/plaza';

/** Una propuesta de La Plaza: lo que se somete a votación y en qué estado está. */
export interface ProposalDto {
  id: string;
  authorId: string;
  title: string;
  description: string;
  kind: ProposalKind;
  mode: ProposalMode;
  status: ProposalStatus;
  createdAt: Date;
  /** Fecha límite del plazo ordinario (createdAt + PLAZO_DIAS). */
  deadlineAt: Date;
  closedAt?: Date;
  closeReason?: CloseReason;
  /** Huella final de la cadena. Solo presente al cerrarse. */
  finalHash?: string;
  /**
   * Se marca cuando la propuesta acumula más votos negativos de los que la vía
   * rápida admite. Es permanente: una anulación posterior no la reactiva.
   */
  fastTrackBlocked: boolean;
}
