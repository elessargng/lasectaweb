import type { CodiceSectionDto } from './CodiceSectionDto';
import type { RuleWithCurrentDto } from './RuleWithCurrentDto';

/** Una sección con sus normas vigentes. */
export interface SectionWithRulesDto extends CodiceSectionDto {
  rules: RuleWithCurrentDto[];
}
