import type { CodiceSectionDto } from '../../../../dto/web/codice/CodiceSectionDto';
import type { CodiceRuleDto } from '../../../../dto/web/codice/CodiceRuleDto';
import type { CodiceVersionDto } from '../../../../dto/web/codice/CodiceVersionDto';
import type { SectionWithRulesDto } from '../../../../dto/web/codice/SectionWithRulesDto';
import type { RuleWithHistoryDto } from '../../../../dto/web/codice/RuleWithHistoryDto';
import type { NormaConVersionDto } from '../../../../dto/web/codice/NormaConVersionDto';
import type { ColaVersionesDto } from '../../../../dto/web/codice/ColaVersionesDto';
import type { VersionEncadenadaDto } from '../../../../dto/web/codice/VersionEncadenadaDto';

/** Las normas del Códice, sus secciones y sus versiones. */
export interface ICodiceRepository {
  listSections(): Promise<CodiceSectionDto[]>;
  createSection(seccion: CodiceSectionDto): Promise<CodiceSectionDto>;
  findSectionByNumber(number: number): Promise<CodiceSectionDto | undefined>;

  /** Las secciones con sus normas vigentes (y las derogadas, si se piden). */
  getCodice(includeRepealed?: boolean): Promise<SectionWithRulesDto[]>;
  findRuleById(id: string): Promise<CodiceRuleDto | undefined>;
  findRuleByReference(reference: string): Promise<CodiceRuleDto | undefined>;
  /** Una norma con todo su histórico, de la versión más reciente a la primera. */
  getRuleWithHistory(ruleId: string): Promise<RuleWithHistoryDto | undefined>;
  /** Los ids de todas las normas, en el orden del Códice (sección y posición). */
  listAllRuleIds(): Promise<string[]>;
  countRules(): Promise<number>;
  /** Las referencias de las normas de una sección (por ejemplo '1.4'). */
  listReferences(sectionNumber: number): Promise<string[]>;

  /** Guarda la norma con su primera versión, en una sola operación. */
  createRule(norma: NormaConVersionDto): Promise<NormaConVersionDto>;
  /**
   * Añade una versión a la norma y la pone en vigor. La anterior no se toca.
   * `encadenar` es la regla del modelo (models/web/codice/versiones) que sella
   * la versión siguiente a partir de la última (undefined si no tiene ninguna):
   * se aplica dentro de la transacción.
   */
  addVersion(ruleId: string, encadenar: (cola: ColaVersionesDto | undefined) => CodiceVersionDto): Promise<CodiceVersionDto>;
  /** La deroga. Su histórico se conserva íntegro. */
  repealRule(ruleId: string, proposalId?: string): Promise<void>;

  findVersionById(id: string): Promise<CodiceVersionDto | undefined>;
  /** La versión que aprobó una votación, si ya se aplicó. */
  findVersionByProposalId(proposalId: string): Promise<CodiceVersionDto | undefined>;
  /** Las versiones de una norma tal y como se sellaron, de la primera a la última. */
  listVersionChain(ruleId: string): Promise<VersionEncadenadaDto[]>;
}
