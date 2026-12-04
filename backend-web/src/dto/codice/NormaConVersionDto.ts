import type { CodiceRuleDto } from './CodiceRuleDto';
import type { CodiceVersionDto } from './CodiceVersionDto';

/** Una norma con su primera versión, ya sellada. */
export interface NormaConVersionDto {
  rule: CodiceRuleDto;
  version: CodiceVersionDto;
}
