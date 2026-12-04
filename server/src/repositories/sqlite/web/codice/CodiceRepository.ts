import { BaseBDRepository } from '../../../BaseBDRepository';
import type { ICodiceRepository } from '../../../../interfaces/repositories/web/codice/ICodiceRepository';
import type { IConexionBD } from '@lasecta/backend-comun/interfaces/database/IConexionBD';
import type { CodiceSectionDto } from '../../../../dto/web/codice/CodiceSectionDto';
import type { CodiceVersionDto } from '../../../../dto/web/codice/CodiceVersionDto';
import type { CodiceRuleDto } from '../../../../dto/web/codice/CodiceRuleDto';
import type { RuleWithCurrentDto } from '../../../../dto/web/codice/RuleWithCurrentDto';
import type { SectionWithRulesDto } from '../../../../dto/web/codice/SectionWithRulesDto';
import type { RuleWithHistoryDto } from '../../../../dto/web/codice/RuleWithHistoryDto';
import type { NormaConVersionDto } from '../../../../dto/web/codice/NormaConVersionDto';
import type { ColaVersionesDto } from '../../../../dto/web/codice/ColaVersionesDto';
import type { VersionEncadenadaDto } from '../../../../dto/web/codice/VersionEncadenadaDto';

/**
 * Las normas del Códice. Las huellas de las versiones no se calculan aquí:
 * llegan selladas por la regla del modelo (models/web/codice/versiones), que se aplica
 * dentro de la transacción sobre la última versión.
 */
export class CodiceRepository extends BaseBDRepository implements ICodiceRepository {
  // ----------------------------------------------------------------- Secciones

  async listSections(): Promise<CodiceSectionDto[]> {
    const rows = await this.bd.todas<any>(
      'SELECT * FROM codice_sections ORDER BY position ASC, number ASC'
    );
    return rows.map(this.mapSection);
  }

  async createSection(section: CodiceSectionDto): Promise<CodiceSectionDto> {
    await this.bd.ejecutar(
      'INSERT INTO codice_sections (id, number, title, icon, position) VALUES (?, ?, ?, ?, ?)',
      [section.id, section.number, section.title, section.icon ?? null, section.position]
    );
    return section;
  }

  async findSectionByNumber(number: number): Promise<CodiceSectionDto | undefined> {
    const row = await this.bd.una<any>('SELECT * FROM codice_sections WHERE number = ?', [number]);
    return row ? this.mapSection(row) : undefined;
  }

  // -------------------------------------------------------------------- Normas

  /**
   * El Códice completo: secciones con sus normas vigentes.
   *
   * Las normas derogadas se excluyen por defecto —el Códice muestra lo que está
   * en vigor— pero su histórico sigue accesible por referencia.
   */
  async getCodice(includeRepealed = false): Promise<SectionWithRulesDto[]> {
    const sections = await this.listSections();

    const rows = await this.bd.todas<any>(
      `SELECT r.*,
              v.id AS v_id, v.version AS v_version, v.body AS v_body,
              v.bullets AS v_bullets, v.proposalId AS v_proposalId,
              v.origin AS v_origin, v.changeNote AS v_changeNote,
              v.createdAt AS v_createdAt, v.prevHash AS v_prevHash,
              v.hash AS v_hash, v.proposalFinalHash AS v_proposalFinalHash,
              (SELECT COUNT(*) - 1 FROM codice_versions cv WHERE cv.ruleId = r.id) AS historyCount
         FROM codice_rules r
         LEFT JOIN codice_versions v ON v.id = r.currentVersionId
        ${includeRepealed ? '' : 'WHERE r.repealedAt IS NULL'}
        ORDER BY r.position ASC, r.reference ASC`
    );

    const bySection = new Map<string, RuleWithCurrentDto[]>();
    for (const row of rows) {
      const rule = this.mapRuleWithCurrent(row);
      const list = bySection.get(row.sectionId) ?? [];
      list.push(rule);
      bySection.set(row.sectionId, list);
    }

    return sections.map((section) => ({
      ...section,
      rules: bySection.get(section.id) ?? []
    }));
  }

  async findRuleById(id: string): Promise<CodiceRuleDto | undefined> {
    const row = await this.bd.una<any>('SELECT * FROM codice_rules WHERE id = ?', [id]);
    return row ? this.mapRule(row) : undefined;
  }

  async findRuleByReference(reference: string): Promise<CodiceRuleDto | undefined> {
    const row = await this.bd.una<any>('SELECT * FROM codice_rules WHERE reference = ?', [reference]);
    return row ? this.mapRule(row) : undefined;
  }

  /**
   * Una norma con todo su histórico, incluidos los datos de la votación que
   * aprobó cada versión.
   */
  async getRuleWithHistory(ruleId: string): Promise<RuleWithHistoryDto | undefined> {
    const ruleRow = await this.bd.una<any>(
      `SELECT r.*, s.number AS sectionNumber, s.title AS sectionTitle
         FROM codice_rules r
         JOIN codice_sections s ON r.sectionId = s.id
        WHERE r.id = ?`,
      [ruleId]
    );
    if (!ruleRow) return undefined;

    const versionRows = await this.bd.todas<any>(
      `SELECT v.*,
              p.title AS proposalTitle,
              p.closedAt AS proposalClosedAt,
              p.finalHash AS currentProposalHash
         FROM codice_versions v
         LEFT JOIN plaza_proposals p ON v.proposalId = p.id
        WHERE v.ruleId = ?
        ORDER BY v.version DESC`,
      [ruleId]
    );

    return {
      ...this.mapRule(ruleRow),
      sectionNumber: ruleRow.sectionNumber,
      sectionTitle: ruleRow.sectionTitle,
      versions: versionRows.map((row) => ({
        ...this.mapVersion(row),
        proposalTitle: row.proposalTitle ?? undefined,
        proposalClosedAt: row.proposalClosedAt ? new Date(row.proposalClosedAt) : undefined,
        // La huella sellada en la versión, no la que tenga la propuesta ahora:
        // si difirieran, es justo lo que la verificación debe detectar.
        proposalFinalHash: row.proposalFinalHash ?? undefined
      }))
    };
  }

  /** Crea una norma con su primera versión, que ya llega sellada. */
  async createRule(norma: NormaConVersionDto): Promise<NormaConVersionDto> {
    const { rule } = norma;
    await this.bd.transaccion(async (bd) => {
      await bd.ejecutar(
        `INSERT INTO codice_rules (id, sectionId, reference, kind, position, currentVersionId, createdAt)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [rule.id, rule.sectionId, rule.reference, rule.kind, rule.position, norma.version.id, rule.createdAt.toISOString()]
      );
      await this.insertarVersion(bd, norma.version);
    });

    return { rule: (await this.findRuleById(rule.id))!, version: (await this.findVersionById(norma.version.id))! };
  }

  /**
   * Añade una versión nueva a una norma y la pone en vigor.
   *
   * La versión anterior no se toca: es lo que permite mostrar el histórico y
   * ver qué decía la norma antes de cada cambio.
   */
  async addVersion(ruleId: string, encadenar: (cola: ColaVersionesDto | undefined) => CodiceVersionDto): Promise<CodiceVersionDto> {
    const version = await this.bd.transaccion(async (bd) => {
      const cola = await bd.una<ColaVersionesDto>(
        'SELECT version, hash FROM codice_versions WHERE ruleId = ? ORDER BY version DESC LIMIT 1',
        [ruleId]
      );
      const nueva = encadenar(cola);
      await this.insertarVersion(bd, nueva);
      await bd.ejecutar('UPDATE codice_rules SET currentVersionId = ? WHERE id = ?', [nueva.id, ruleId]);
      return nueva;
    });

    return (await this.findVersionById(version.id))!;
  }

  private async insertarVersion(bd: IConexionBD, v: CodiceVersionDto): Promise<void> {
    await bd.ejecutar(
      `INSERT INTO codice_versions
         (id, ruleId, version, body, bullets, proposalId, origin, changeNote, createdAt,
          prevHash, hash, proposalFinalHash)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        v.id,
        v.ruleId,
        v.version,
        v.body,
        JSON.stringify(v.bullets),
        v.proposalId ?? null,
        v.origin,
        v.changeNote ?? null,
        v.createdAt.toISOString(),
        v.prevHash,
        v.hash,
        v.proposalFinalHash ?? null
      ]
    );
  }

  /** Deroga una norma. Su histórico se conserva íntegro. */
  async repealRule(ruleId: string, proposalId?: string): Promise<void> {
    await this.bd.ejecutar(
      'UPDATE codice_rules SET repealedAt = ?, repealedByProposalId = ? WHERE id = ?',
      [new Date().toISOString(), proposalId ?? null, ruleId]
    );
  }

  /** Las versiones de una norma tal y como entraron en su huella, de la primera a la última. */
  async listVersionChain(ruleId: string): Promise<VersionEncadenadaDto[]> {
    const rows = await this.bd.todas<any>(
      'SELECT * FROM codice_versions WHERE ruleId = ? ORDER BY version ASC',
      [ruleId]
    );

    return rows.map((row) => ({
      ruleId: row.ruleId,
      version: row.version,
      body: row.body,
      bullets: this.parseBullets(row.bullets),
      origin: row.origin,
      proposalId: row.proposalId ?? undefined,
      proposalFinalHash: row.proposalFinalHash ?? undefined,
      createdAt: row.createdAt,
      prevHash: row.prevHash ?? '',
      hash: row.hash ?? ''
    }));
  }

  async listAllRuleIds(): Promise<string[]> {
    const rows = await this.bd.todas<any>(
      `SELECT r.id FROM codice_rules r
         LEFT JOIN codice_sections s ON r.sectionId = s.id
        ORDER BY s.position ASC, s.number ASC, r.position ASC, r.reference ASC`
    );
    return rows.map((r) => r.id);
  }

  async findVersionById(id: string): Promise<CodiceVersionDto | undefined> {
    const row = await this.bd.una<any>('SELECT * FROM codice_versions WHERE id = ?', [id]);
    return row ? this.mapVersion(row) : undefined;
  }

  /** La versión que aprobó una votación, si ya se aplicó. */
  async findVersionByProposalId(proposalId: string): Promise<CodiceVersionDto | undefined> {
    const row = await this.bd.una<any>('SELECT * FROM codice_versions WHERE proposalId = ?', [proposalId]);
    return row ? this.mapVersion(row) : undefined;
  }

  /** Las referencias de las normas de una sección, por ejemplo '1.7'. */
  async listReferences(sectionNumber: number): Promise<string[]> {
    const rows = await this.bd.todas<any>(
      `SELECT r.reference FROM codice_rules r
         JOIN codice_sections s ON r.sectionId = s.id
        WHERE s.number = ?`,
      [sectionNumber]
    );
    return rows.map((row) => String(row.reference));
  }

  async countRules(): Promise<number> {
    const row = await this.bd.una<any>('SELECT COUNT(*) AS count FROM codice_rules');
    return row?.count ?? 0;
  }

  // --------------------------------------------------------------------- Mapeo

  private mapSection = (row: any): CodiceSectionDto => ({
    id: row.id,
    number: row.number,
    title: row.title,
    icon: row.icon ?? undefined,
    position: row.position ?? 0
  });

  private mapRule = (row: any): CodiceRuleDto => ({
    id: row.id,
    sectionId: row.sectionId,
    reference: row.reference,
    kind: row.kind,
    position: row.position ?? 0,
    currentVersionId: row.currentVersionId ?? undefined,
    repealedAt: row.repealedAt ? new Date(row.repealedAt) : undefined,
    repealedByProposalId: row.repealedByProposalId ?? undefined,
    createdAt: new Date(row.createdAt)
  });

  private mapVersion = (row: any): CodiceVersionDto => ({
    id: row.id,
    ruleId: row.ruleId,
    version: row.version,
    body: row.body,
    bullets: this.parseBullets(row.bullets),
    proposalId: row.proposalId ?? undefined,
    origin: row.origin,
    changeNote: row.changeNote ?? undefined,
    createdAt: new Date(row.createdAt),
    prevHash: row.prevHash ?? undefined,
    hash: row.hash ?? undefined,
    proposalFinalHash: row.proposalFinalHash ?? undefined
  });

  private mapRuleWithCurrent = (row: any): RuleWithCurrentDto => ({
    ...this.mapRule(row),
    current: row.v_id
      ? {
          id: row.v_id,
          ruleId: row.id,
          version: row.v_version,
          body: row.v_body,
          bullets: this.parseBullets(row.v_bullets),
          proposalId: row.v_proposalId ?? undefined,
          origin: row.v_origin,
          changeNote: row.v_changeNote ?? undefined,
          createdAt: new Date(row.v_createdAt),
          prevHash: row.v_prevHash ?? undefined,
          hash: row.v_hash ?? undefined,
          proposalFinalHash: row.v_proposalFinalHash ?? undefined
        }
      : undefined,
    historyCount: Math.max(0, row.historyCount ?? 0)
  });

  private parseBullets(raw: any): string[] {
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
}
