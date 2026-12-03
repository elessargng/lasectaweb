import crypto from 'crypto';
import type { ICodiceRepository } from '../../../interfaces/repositories/web/codice/ICodiceRepository';
import type { CodiceSectionDto } from '../../../dto/web/codice/CodiceSectionDto';
import type { CodiceRuleDto } from '../../../dto/web/codice/CodiceRuleDto';
import type { CodiceVersionDto } from '../../../dto/web/codice/CodiceVersionDto';
import type { SectionWithRulesDto } from '../../../dto/web/codice/SectionWithRulesDto';
import type { RuleWithHistoryDto } from '../../../dto/web/codice/RuleWithHistoryDto';
import type { NormaConVersionDto } from '../../../dto/web/codice/NormaConVersionDto';
import type { NuevaNormaDto } from '../../../dto/web/codice/NuevaNormaDto';
import type { NuevaVersionCodiceDto } from '../../../dto/web/codice/NuevaVersionCodiceDto';
import { verifyVersionChain } from '../plaza/ledger';
import { siguienteReferencia, versionSiguiente } from './versiones';

/**
 * El Códice: sus secciones y sus normas, cuyo texto vive en versiones que nunca
 * se modifican. Cambiar una norma añade una versión sellada y le pasa la vigencia.
 */
export class CodiceModel {
  constructor(private readonly codice: ICodiceRepository) {}

  secciones(): Promise<CodiceSectionDto[]> {
    return this.codice.listSections();
  }

  crearSeccion(seccion: Omit<CodiceSectionDto, 'id'>): Promise<CodiceSectionDto> {
    return this.codice.createSection({ id: crypto.randomUUID(), ...seccion });
  }

  seccionPorNumero(numero: number): Promise<CodiceSectionDto | undefined> {
    return this.codice.findSectionByNumber(numero);
  }

  /** Las secciones con sus normas vigentes (y las derogadas, si se piden). */
  completo(conDerogadas = false): Promise<SectionWithRulesDto[]> {
    return this.codice.getCodice(conDerogadas);
  }

  norma(id: string): Promise<CodiceRuleDto | undefined> {
    return this.codice.findRuleById(id);
  }

  normaPorReferencia(referencia: string): Promise<CodiceRuleDto | undefined> {
    return this.codice.findRuleByReference(referencia);
  }

  /** La norma con su histórico, de la versión más reciente a la primera. */
  historial(id: string): Promise<RuleWithHistoryDto | undefined> {
    return this.codice.getRuleWithHistory(id);
  }

  idsDeNormas(): Promise<string[]> {
    return this.codice.listAllRuleIds();
  }

  cuantas(): Promise<number> {
    return this.codice.countRules();
  }

  /** La siguiente referencia libre de una sección (tras la 1.6, la 1.7). */
  async siguienteReferencia(numeroDeSeccion: number): Promise<string> {
    return siguienteReferencia(numeroDeSeccion, await this.codice.listReferences(numeroDeSeccion));
  }

  /** Crea la norma con su primera versión, ya sellada. */
  crearNorma(datos: NuevaNormaDto): Promise<NormaConVersionDto> {
    const { sectionId, reference, kind, position, ...texto } = datos;
    const ahora = new Date();
    const ruleId = crypto.randomUUID();
    const versionId = crypto.randomUUID();
    return this.codice.createRule({
      rule: { id: ruleId, sectionId, reference, kind, position, currentVersionId: versionId, createdAt: ahora },
      version: versionSiguiente(undefined, { id: versionId, ruleId, ...texto, bullets: texto.bullets ?? [], createdAt: ahora }),
    });
  }

  /** Le añade una versión, encadenada con la última, y la pone en vigor. */
  nuevaVersion(datos: NuevaVersionCodiceDto): Promise<CodiceVersionDto> {
    const version = { id: crypto.randomUUID(), ...datos, bullets: datos.bullets ?? [], createdAt: new Date() };
    return this.codice.addVersion(datos.ruleId, (cola) => versionSiguiente(cola, version));
  }

  derogar(ruleId: string, proposalId?: string): Promise<void> {
    return this.codice.repealRule(ruleId, proposalId);
  }

  version(id: string): Promise<CodiceVersionDto | undefined> {
    return this.codice.findVersionById(id);
  }

  /** La versión que aprobó una votación, si ya se aplicó. */
  versionDeLaVotacion(proposalId: string): Promise<CodiceVersionDto | undefined> {
    return this.codice.findVersionByProposalId(proposalId);
  }

  /** Comprueba que la cadena de versiones de la norma encaja: que nadie ha editado su texto por debajo. */
  async comprobarCadena(
    ruleId: string,
  ): Promise<{ ok: boolean; problem?: string; brokenAtVersion?: number; versionsChecked: number }> {
    const versiones = await this.codice.listVersionChain(ruleId);
    return { ...verifyVersionChain(versiones), versionsChecked: versiones.length };
  }
}
