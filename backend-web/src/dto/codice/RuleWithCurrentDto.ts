import type { CodiceRuleDto } from './CodiceRuleDto';
import type { CodiceVersionDto } from './CodiceVersionDto';

/** Una norma con su versión vigente resuelta, para mostrarla en el Códice. */
export interface RuleWithCurrentDto extends CodiceRuleDto {
  current?: CodiceVersionDto;
  /** Número de versiones anteriores. Si es 0, nunca se ha modificado. */
  historyCount: number;
}
