import { CodiceRepository } from '../../../repositories/sqlite/web/codice/CodiceRepository';
import { PlazaRepository } from '../../../repositories/sqlite/web/plaza/PlazaRepository';
import type { ICodiceRepository } from '../../../interfaces/repositories/web/codice/ICodiceRepository';
import type { IPlazaRepository } from '../../../interfaces/repositories/web/plaza/IPlazaRepository';
import { CodiceModel } from '../../../models/web/codice/CodiceModel';
import { PropuestaModel } from '../../../models/web/plaza/PropuestaModel';
import { normaFundacional, seccionNueva, textosFundacionales, type SeccionFundacional } from '../../../models/web/codice/fundacional';
import { derogacion, motivoParaNoAplicar, notaDeCambio, problemaAlCrear, problemaAlModificar } from '../../../models/web/codice/aplicacion';
import { aplicadaSinRastro, anotarRespaldos, problemaDeAnclas, votacionesQueRespaldan, type Respaldo } from '../../../models/web/codice/verificacion';
import { posicionDeReferencia, versionVigente } from '../../../models/web/codice/versiones';
import type { SectionWithRulesDto } from '../../../dto/web/codice/SectionWithRulesDto';
import type { RuleWithHistoryDto } from '../../../dto/web/codice/RuleWithHistoryDto';
import type { CodiceSectionDto } from '../../../dto/web/codice/CodiceSectionDto';
import type { CodiceProblemDto } from '../../../dto/web/codice/CodiceProblemDto';
import { VerificationResult } from '../../../models/web/plaza/plaza';
import seed from '../../../infra/semillas/codiceSeed.json';
import { PlazaService } from '../plaza/PlazaService';

/** El Códice anterior a La Plaza, del repositorio. */
const SEMILLA = seed as SeccionFundacional[];
const FUNDACIONALES = textosFundacionales(SEMILLA);

export class CodiceService {
  /**
   * Verificación de una votación: sin ella no se aplica nada, porque una
   * votación que no se puede verificar no cambia las leyes. La Plaza y el Códice
   * dependen el uno del otro: la Plaza que crea su Códice le pasa su propia
   * verificación; si no se pasa, el Códice crea una Plaza que lo usa a él.
   */
  private verifyProposal: (proposalId: string) => Promise<VerificationResult>;
  private plaza?: PlazaService;

  private readonly codice: CodiceModel;
  private readonly propuestas: PropuestaModel;

  constructor(
    codice: ICodiceRepository = new CodiceRepository(),
    plaza: IPlazaRepository = new PlazaRepository(),
    verifyProposal?: (proposalId: string) => Promise<VerificationResult>
  ) {
    this.codice = new CodiceModel(codice);
    this.propuestas = new PropuestaModel(plaza);
    this.verifyProposal =
      verifyProposal ??
      ((proposalId) => (this.plaza ??= new PlazaService(plaza, this)).verifyProposal(proposalId));
  }

  /**
   * Carga el Códice vigente la primera vez que arranca (lo llama tareas.ts).
   *
   * Sus normas son anteriores a La Plaza y no se votaron (models/web/codice/fundacional).
   * La votación solo es obligatoria para las normas nuevas y para modificar las
   * existentes; lo que ya estaba en vigor sigue en vigor.
   *
   * Es idempotente: si ya hay normas cargadas, no hace nada.
   */
  async cargarFundacional(): Promise<void> {
    if ((await this.codice.cuantas()) > 0) return;

    console.log('[CODICE SEED] Cargando el Códice vigente en base de datos...');
    let secciones = 0;
    let normas = 0;

    for (const section of SEMILLA) {
      let guardada = await this.codice.seccionPorNumero(section.number);
      if (!guardada) {
        guardada = await this.codice.crearSeccion(seccionNueva(section));
        secciones++;
      }

      for (const article of section.articles) {
        if (await this.codice.normaPorReferencia(article.reference)) continue;
        await this.codice.crearNorma(normaFundacional(article, guardada.id));
        normas++;
      }
    }

    console.log(`[CODICE SEED] Códice cargado: ${secciones} secciones y ${normas} normas fundacionales.`);
  }

  async getCodice(includeRepealed = false): Promise<SectionWithRulesDto[]> {
    return this.codice.completo(includeRepealed);
  }

  async listSections(): Promise<CodiceSectionDto[]> {
    return this.codice.secciones();
  }

  /** Una norma con su histórico y la votación que aprobó cada versión. */
  async getRuleHistory(ruleId: string): Promise<RuleWithHistoryDto | undefined> {
    return this.codice.historial(ruleId);
  }

  /**
   * Una norma con su versión vigente, sin el histórico.
   *
   * La usa La Plaza para mostrar, junto a una propuesta de cambio, lo que la
   * norma dice ahora mismo.
   */
  async getRuleWithCurrent(ruleId: string) {
    const history = await this.codice.historial(ruleId);
    if (!history) return undefined;

    const current = versionVigente(history);
    return {
      reference: history.reference,
      current: current
        ? { body: current.body, bullets: current.bullets, version: current.version }
        : undefined
    };
  }

  async getSectionById(sectionId: string) {
    const sections = await this.codice.secciones();
    return sections.find((s) => s.id === sectionId);
  }

  /**
   * Aplica al Códice el resultado de una votación aprobada.
   *
   * Se llama al cerrarse una propuesta que apuntaba a una norma. Antes de tocar
   * nada verifica la votación completa: la cadena, que el enunciado no se haya
   * editado tras convocar y que el resultado sea el que dan los votos. Lo que se
   * aplica es el texto que se votó, o nada (models/web/codice/aplicacion).
   *
   * Es idempotente: aplicar dos veces la misma votación no genera versiones
   * duplicadas, aunque alguien haya vaciado appliedAt.
   */
  async applyApprovedProposal(proposalId: string): Promise<{ applied: boolean; reason?: string }> {
    const proposal = await this.propuestas.buscar(proposalId);
    if (!proposal) return { applied: false, reason: 'La propuesta no existe.' };

    const target = await this.propuestas.objetivo(proposalId);
    const motivo = motivoParaNoAplicar(proposal, target);
    if (motivo) return { applied: false, reason: motivo };

    const check = await this.verifyProposal(proposalId);
    if (!check.ok) {
      return {
        applied: false,
        reason: `La votación no supera la verificación y no se aplica: ${check.problem}`
      };
    }

    // La huella final de la votación queda sellada en la versión, de forma que
    // se pueda comprobar que el texto en vigor es el que se votó.
    const sellado = { origin: 'votacion' as const, proposalId, proposalFinalHash: proposal.finalHash, changeNote: notaDeCambio(proposal) };

    switch (target.targetAction) {
      case 'crear': {
        // Si la versión ya existe, la votación se aplicó y solo faltaba anotarlo.
        if (await this.codice.versionDeLaVotacion(proposalId)) break;
        const section = target.proposedBody && target.proposedSectionId
          ? (await this.codice.secciones()).find((s) => s.id === target.proposedSectionId)
          : undefined;
        const problema = problemaAlCrear(target, section);
        if (problema || !section) return { applied: false, reason: problema ?? 'La sección no existe.' };

        const reference = await this.codice.siguienteReferencia(section.number);
        await this.codice.crearNorma({
          sectionId: section.id,
          reference,
          kind: proposal.kind,
          position: posicionDeReferencia(reference),
          body: target.proposedBody!,
          bullets: target.proposedBullets ?? [],
          ...sellado
        });
        break;
      }

      case 'modificar': {
        if (await this.codice.versionDeLaVotacion(proposalId)) break;
        const rule = target.proposedBody && target.targetRuleId ? await this.codice.norma(target.targetRuleId) : undefined;
        const problema = problemaAlModificar(target, rule);
        if (problema) return { applied: false, reason: problema };

        // Añade una versión nueva y la pone en vigor. La anterior se conserva.
        await this.codice.nuevaVersion({
          ruleId: target.targetRuleId!,
          body: target.proposedBody!,
          bullets: target.proposedBullets ?? [],
          ...sellado
        });
        break;
      }

      case 'derogar': {
        const rule = target.targetRuleId ? await this.codice.norma(target.targetRuleId) : undefined;
        const queHacer = derogacion(target, rule, proposalId);
        if (typeof queHacer === 'object') return { applied: false, reason: queHacer.problema };
        if (queHacer === 'derogar') await this.codice.derogar(target.targetRuleId!, proposalId);
        break;
      }

      default:
        return { applied: false, reason: 'Acción desconocida.' };
    }

    await this.propuestas.marcarAplicada(proposalId);
    return { applied: true };
  }

  /**
   * Verifica el Códice: que nadie ha editado el texto de una ley por debajo y
   * que lo que está en vigor es exactamente lo que se votó.
   *
   * La cadena de versiones por sí sola no basta: sus huellas no llevan ningún
   * secreto, así que quien pueda escribir en la base de datos puede cambiar un
   * texto y recalcularlas. Por eso cada versión se cruza además con su ancla
   * (models/web/codice/verificacion): la votación que la aprobó (cuyo registro es
   * público y verificable desde fuera) o, en las fundacionales, el Códice
   * original del repositorio.
   *
   * Devuelve solo las normas con problemas: el Códice tiene decenas de normas y
   * el vigilante solo necesita saber qué falla.
   */
  async verifyCodice(): Promise<CodiceProblemDto[]> {
    const problems: CodiceProblemDto[] = [];
    /** Votaciones que respaldan algún cambio del Códice. */
    const backing = new Set<string>();

    for (const ruleId of await this.codice.idsDeNormas()) {
      const chain = await this.codice.comprobarCadena(ruleId);
      const rule = await this.codice.historial(ruleId);

      if (!chain.ok) {
        problems.push({
          ruleId,
          reference: rule?.reference,
          ok: false,
          problem: chain.problem ?? 'La cadena de versiones está rota.',
          brokenAtVersion: chain.brokenAtVersion,
          versionsChecked: chain.versionsChecked
        });
        continue;
      }
      if (!rule) continue;

      // Se anotan primero todas las votaciones que respaldan algo de esta norma,
      // para que un problema en ella no se avise además como "votación aplicada
      // sin rastro".
      const ids = votacionesQueRespaldan(rule);
      const repetida = anotarRespaldos(backing, ids);
      const problem = problemaDeAnclas(rule, {
        repetida,
        fundacionales: FUNDACIONALES,
        respaldos: await this.respaldos(ids)
      });
      if (problem) {
        problems.push({
          ruleId,
          reference: rule.reference,
          ok: false,
          problem: problem.text,
          brokenAtVersion: problem.version,
          versionsChecked: chain.versionsChecked
        });
      }
    }

    // Al revés: toda votación aplicada debe haber dejado su rastro.
    for (const proposalId of await this.propuestas.aplicadas()) {
      if (backing.has(proposalId)) continue;

      const propuesta = await this.propuestas.buscar(proposalId);
      const objetivo = await this.propuestas.objetivo(proposalId);
      const rule = objetivo.targetRuleId ? await this.codice.norma(objetivo.targetRuleId) : undefined;
      problems.push(aplicadaSinRastro(proposalId, { propuesta, objetivo }, rule));
    }

    return problems;
  }

  /** Las votaciones que respaldan una norma, con su verificación si se aprobaron. */
  private async respaldos(ids: string[]): Promise<Map<string, Respaldo>> {
    const respaldos = new Map<string, Respaldo>();
    for (const id of ids) {
      if (respaldos.has(id)) continue;
      const propuesta = await this.propuestas.buscar(id);
      const objetivo = propuesta ? await this.propuestas.objetivo(id) : {};
      const verificacion = propuesta?.status === 'aprobada' ? await this.verifyProposal(id) : undefined;
      respaldos.set(id, { propuesta, objetivo, verificacion });
    }
    return respaldos;
  }

  /**
   * Aplica todas las votaciones aprobadas que aún no se han reflejado en el
   * Códice. Lo llama el vigilante, para que un cierre que no llegara a
   * aplicarse en su momento no se quede sin efecto.
   */
  async applyPendingProposals(): Promise<string[]> {
    const pending = await this.propuestas.aprobadasSinAplicar();
    const applied: string[] = [];
    for (const id of pending) {
      const result = await this.applyApprovedProposal(id);
      if (result.applied) applied.push(id);
      else console.warn(`[Codice] La votación ${id} sigue sin aplicarse: ${result.reason}`);
    }
    return applied;
  }
}
