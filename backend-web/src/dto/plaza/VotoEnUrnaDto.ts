import type { LedgerEntryDto } from './LedgerEntryDto';

/** Un voto encontrado en la urna por su token, y si ya está anulado. */
export interface VotoEnUrnaDto {
  entry: LedgerEntryDto;
  annulled: boolean;
}
