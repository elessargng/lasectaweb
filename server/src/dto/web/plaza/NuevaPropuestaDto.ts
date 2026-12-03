import type { ProposalDto } from './ProposalDto';
import type { ProposalTargetDto } from './ProposalTargetDto';
import type { LedgerEntryDto } from './LedgerEntryDto';

/** Una propuesta por guardar, con lo que cambia en el Códice y su apertura ya sellada. */
export interface NuevaPropuestaDto {
  proposal: ProposalDto;
  target?: ProposalTargetDto;
  /** La primera entrada de su cadena. */
  opening: LedgerEntryDto;
}
