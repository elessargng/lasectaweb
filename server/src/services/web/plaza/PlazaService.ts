import crypto from 'crypto';
import { PlazaRepository } from '../../../repositories/sqlite/web/plaza/PlazaRepository';
import type { IPlazaRepository } from '../../../interfaces/repositories/web/plaza/IPlazaRepository';
import { computeTally, verifyChain } from '../../../models/web/plaza/ledger';
import { bloqueaViaRapida, cierreQueToca } from '../../../models/web/plaza/cierre';
import { comprobacionDeSello, comprobarConvocatoria, comprobarVoto, nuevaPropuesta } from '../../../models/web/plaza/propuesta';
import { problemaDelCuadre, problemaDelEnunciado, problemaDelResultado } from '../../../models/web/plaza/verificacion';
import { archivoPublico, comprobarPublicable } from '../../../models/web/plaza/archivoPublico';
import { PropuestaModel } from '../../../models/web/plaza/PropuestaModel';
import { VotacionModel } from '../../../models/web/plaza/VotacionModel';
import { ComentarioPlazaModel } from '../../../models/web/plaza/ComentarioPlazaModel';
import type { ProposalDto } from '../../../dto/web/plaza/ProposalDto';
import type { ProposalCommentDto } from '../../../dto/web/plaza/ProposalCommentDto';
import type { ConvocatoriaDto } from '../../../dto/web/plaza/ConvocatoriaDto';
import type { PlazaResultAnnouncement } from '../../../infra/mailer';
import { CodiceService } from '../codice/CodiceService';
import { AvisosPlazaService } from './AvisosPlazaService';
import type { VoteChoice, Tally, ReceiptLookup, VerificationResult } from '../../../models/web/plaza/plaza';

export class PlazaService {
  /**
   * El servicio del Códice se inyecta después de construir ambos, porque cada
   * uno necesita al otro: La Plaza aplica los cambios al aprobarse una
   * votación, y el Códice consulta las propuestas para mostrar su histórico.
   */
  private codiceService?: { applyApprovedProposal(id: string): Promise<{ applied: boolean }> };

  /**
   * Lectura del Códice, para poder mostrar junto a una propuesta el texto que
   * la norma tiene ahora mismo y compararlo con el que se propone.
   */
  private codiceReader?: {
    getRuleWithCurrent(ruleId: string): Promise<
      | {
          reference: string;
          current?: { body: string; bullets: string[]; version: number };
        }
      | undefined
    >;
    getSectionById(sectionId: string): Promise<{ number: number; title: string } | undefined>;
  };

  /** El Códice de esta Plaza (el vigilante lo usa para aplicar y verificar las leyes). */
  readonly codice: CodiceService;

  private readonly propuestas: PropuestaModel;
  private readonly votacion: VotacionModel;
  private readonly comentarios: ComentarioPlazaModel;

  /**
   * @param plaza Las votaciones guardadas.
   * @param codice El Códice al que se aplican las votaciones; por defecto, uno
   *   que verifica las votaciones con esta misma Plaza.
   * @param resultNotifier Envío del resultado a la comunidad (por defecto, por correo).
   */
  constructor(
    plaza: IPlazaRepository = new PlazaRepository(),
    codice?: CodiceService,
    private resultNotifier?: (result: PlazaResultAnnouncement) => Promise<void>,
  ) {
    this.propuestas = new PropuestaModel(plaza);
    this.votacion = new VotacionModel(plaza);
    this.comentarios = new ComentarioPlazaModel(plaza);
    this.codice = codice ?? new CodiceService(undefined, plaza, (id) => this.verifyProposal(id));
    this.codiceService = this.codice;
    this.codiceReader = this.codice;
    this.resultNotifier ??= (result) => new AvisosPlazaService().anunciarResultado(result);
  }

  // ---------------------------------------------------------------- Propuestas

  /**
   * Crea una propuesta. Cualquier persona registrada puede convocar: La Plaza
   * es horizontal y no hay ningún rol con permiso especial para proponer.
   */
  async createProposal(params: ConvocatoriaDto): Promise<ProposalDto> {
    comprobarConvocatoria(params);
    const proposal = nuevaPropuesta(params, crypto.randomUUID(), new Date());
    return this.propuestas.convocar(proposal, params.target);
  }

  async listProposals(status?: string) {
    return this.propuestas.listar(status);
  }

  /**
   * Detalle de una propuesta. La lista de votantes solo se incluye si está
   * cerrada: verla en vivo invitaría a presionar a quien no ha votado, y no
   * aporta nada a la comprobación.
   */
  async getProposalDetail(proposalId: string, viewerId?: string) {
    const proposal = await this.propuestas.buscar(proposalId);
    if (!proposal) return undefined;

    const tally = await this.getTally(proposalId);
    const comments = await this.comentarios.deLaPropuesta(proposalId);
    const closed = proposal.status !== 'abierta';

    return {
      proposal,
      tally,
      comments,
      // Qué cambia exactamente en el Códice. Sin esto la gente votaría a ciegas:
      // el título y la explicación dicen qué se pretende, pero no el texto que
      // quedará escrito si se aprueba.
      change: await this.getProposedChange(proposalId),
      voters: closed ? await this.votacion.votantes(proposalId) : undefined,
      // Cada persona ve su propio estado de participación. Es un dato que solo
      // ve ella, y le permite detectar que consta como votante sin haberlo sido.
      hasVoted: viewerId ? await this.votacion.haParticipado(proposalId, viewerId) : undefined,
      // Tras anular un voto en modo secreto la persona sigue constando como
      // participante, pero puede —y debe poder— votar de nuevo. Sin este dato
      // la interfaz le ocultaría los botones y se quedaría fuera de la votación.
      canVote: viewerId ? await this.canUserVote(proposalId, viewerId) : undefined
    };
  }

  /**
   * ¿Puede esta persona emitir un voto ahora mismo?
   *
   * Es cierto si nunca ha votado, o si votó y anuló su voto al comprobarlo y la
   * votación sigue abierta. Aplica exactamente el mismo criterio que castVote,
   * para que la interfaz no ofrezca algo que el servidor vaya a rechazar.
   */
  private async canUserVote(proposalId: string, userId: string): Promise<boolean> {
    const proposal = await this.propuestas.buscar(proposalId);
    if (!proposal || proposal.status !== 'abierta') return false;

    const participated = await this.votacion.haParticipado(proposalId, userId);
    if (!participated) return true;

    return this.votacion.puedeRevotar(proposalId, userId);
  }

  /**
   * El cambio que propone una votación, con el texto vigente al lado para poder
   * compararlos.
   *
   * Devuelve undefined si la propuesta no toca el Códice (un acuerdo puntual).
   *
   * El texto vigente se lee en el momento de consultar, no se congela: si la
   * norma cambiara mientras la votación está abierta, la comparación seguiría
   * siendo con lo que dice el Códice de verdad.
   */
  private async getProposedChange(proposalId: string) {
    const target = await this.propuestas.objetivo(proposalId);
    if (!target.targetAction) return undefined;

    const base = {
      action: target.targetAction,
      proposedBody: target.proposedBody,
      proposedBullets: target.proposedBullets ?? [],
      appliedAt: target.appliedAt
    };

    if (!this.codiceReader) return base;

    // Norma afectada: la que se modifica o deroga.
    if (target.targetRuleId) {
      const rule = await this.codiceReader.getRuleWithCurrent(target.targetRuleId);
      return {
        ...base,
        reference: rule?.reference,
        currentBody: rule?.current?.body,
        currentBullets: rule?.current?.bullets ?? [],
        currentVersion: rule?.current?.version
      };
    }

    // Norma nueva: en qué sección iría.
    if (target.proposedSectionId) {
      const section = await this.codiceReader.getSectionById(target.proposedSectionId);
      return {
        ...base,
        sectionNumber: section?.number,
        sectionTitle: section?.title
      };
    }

    return base;
  }

  // --------------------------------------------------------------------- Voto

  /**
   * Emite un voto. Si la persona ya participó y su voto sigue vigente, se
   * rechaza; si lo anuló al comprobarlo (modo secreto), el nuevo voto se marca
   * como revoto para que las cuentas sigan cuadrando.
   */
  async castVote(
    proposalId: string,
    userId: string,
    choice: VoteChoice,
    /**
     * Sello generado por el navegador de quien vota. Es obligatorio: el
     * servidor no puede generarlo en su lugar, porque entonces conocería la
     * credencial que permite localizar y anular ese voto.
     */
    seal: string
  ): Promise<{ closed: boolean }> {
    comprobarVoto(choice, seal);

    const proposal = await this.propuestas.buscar(proposalId);
    if (!proposal) throw new Error('La propuesta no existe.');
    if (proposal.status !== 'abierta') throw new Error('Esta votación ya está cerrada.');

    const alreadyParticipated = await this.votacion.haParticipado(proposalId, userId);

    let isRevote = false;
    if (alreadyParticipated) {
      // Consta como participante: solo puede volver a votar si fue su propio
      // voto el que se anuló. El turno se anota en su participación, no en el
      // registro, porque el registro no tiene identidades y comparar totales
      // permitiría que una persona gastase el turno de otra.
      if (!(await this.votacion.puedeRevotar(proposalId, userId))) {
        throw new Error('Ya has votado en esta propuesta.');
      }
      isRevote = true;
    }

    await this.votacion.votar({ proposalId, userId, choice, isRevote, seal });

    // Los umbrales se evalúan en cada voto, no en una pasada diaria: en cuanto
    // se cumplen las condiciones de la vía rápida, la votación se cierra.
    const closed = await this.evaluateThresholds(proposalId);

    return { closed };
  }

  /**
   * PRIMERA FASE: consulta la urna y, en modo secreto, destruye el voto.
   *
   * Recibe únicamente el token de urna derivado del sello, nunca el sello
   * entero. Esta operación no toca el censo y no sabe de quién es el voto: por
   * eso quien presente un sello ajeno puede destruir ese voto, pero no obtiene
   * nada a cambio.
   *
   * Devolver el turno de voto es la segunda fase (releaseTurn), que el cliente
   * hace por separado con el otro token.
   */
  async checkReceipt(proposalId: string, urnaToken: string): Promise<ReceiptLookup> {
    const proposal = await this.propuestas.buscar(proposalId);
    if (!proposal) throw new Error('La propuesta no existe.');

    const { recibo, anular } = comprobacionDeSello(proposal, await this.votacion.buscarVoto(proposalId, urnaToken));
    if (anular) await this.votacion.anular(proposalId, anular);
    return recibo;
  }

  /**
   * SEGUNDA FASE: devuelve el turno de voto a quien presente su token de censo.
   *
   * Va contra el censo y solo puede marcar la fila cuya huella coincide con el
   * token, así que únicamente rehabilita a su propietario. No recibe ni consulta
   * nada de la urna: el servidor no puede relacionar esta llamada con el voto
   * que se destruyó en la primera fase.
   *
   * El cliente la invoca tras anular, separada en el tiempo de la primera.
   */
  async releaseTurn(proposalId: string, censoToken: string): Promise<boolean> {
    const proposal = await this.propuestas.buscar(proposalId);
    if (!proposal) throw new Error('La propuesta no existe.');
    // Con la votación cerrada no hay turno que devolver.
    if (proposal.status !== 'abierta') return false;

    return this.votacion.devolverTurno(proposalId, censoToken);
  }

  // ---------------------------------------------------------------- Recuento

  async getTally(proposalId: string): Promise<Tally> {
    const entries = await this.votacion.registro(proposalId);
    const counts = computeTally(entries);
    const participantes = await this.votacion.participantes(proposalId);
    return { ...counts, participantes };
  }

  /**
   * Comprueba si la propuesta debe cerrarse y la cierra si procede.
   *
   * Devuelve true si la votación ha quedado cerrada en esta llamada.
   */
  async evaluateThresholds(proposalId: string, now = new Date()): Promise<boolean> {
    const proposal = await this.propuestas.buscar(proposalId);
    if (!proposal || proposal.status !== 'abierta') return false;

    const tally = await this.getTally(proposalId);

    if (bloqueaViaRapida(proposal, tally)) {
      await this.propuestas.bloquearViaRapida(proposalId);
      proposal.fastTrackBlocked = true;
    }

    const cierre = cierreQueToca(proposal, tally, now);
    if (!cierre) return false;

    await this.votacion.cerrar(proposalId, cierre);
    if (cierre.approved) await this.applyToCodice(proposalId);
    this.announceInBackground(proposalId);
    return true;
  }

  /**
   * Traslada al Códice el resultado de una votación aprobada.
   *
   * Si falla, se registra y no se interrumpe el cierre: la votación ya está
   * decidida y el vigilante reintentará aplicar el cambio en su próximo ciclo.
   */
  private async applyToCodice(proposalId: string): Promise<void> {
    if (!this.codiceService) return;
    try {
      await this.codiceService.applyApprovedProposal(proposalId);
    } catch (error) {
      console.error(
        `[PlazaService] No se pudo aplicar la votación ${proposalId} al Códice:`,
        error
      );
    }
  }

  /**
   * El cierre puede ocurrir al emitir un voto: el correo sale sin hacer esperar
   * a quien vota. Si falla, el vigilante lo reintenta.
   */
  private announceInBackground(proposalId: string): void {
    this.announceResult(proposalId).catch((error) =>
      console.error(`[PlazaService] No se pudo anunciar la votación ${proposalId}:`, error)
    );
  }

  /**
   * Anuncia a toda la comunidad el resultado de una votación cerrada, con su
   * huella final y, en los edictos aprobados, el texto que entra en vigor.
   *
   * Cada correo es una copia del resultado fuera del servidor: si alguien
   * alterase o borrase la votación más tarde, los buzones de la comunidad
   * conservarían lo que se decidió.
   *
   * Devuelve true si el correo ha salido en esta llamada.
   */
  async announceResult(proposalId: string): Promise<boolean> {
    if (!this.resultNotifier) return false;
    if (!(await this.propuestas.reservarAnuncio(proposalId))) return false;

    try {
      const proposal = await this.propuestas.buscar(proposalId);
      if (!proposal || proposal.status === 'abierta' || !proposal.finalHash) {
        throw new Error('La votación no está cerrada.');
      }

      const tally = await this.getTally(proposalId);
      // Se anuncia aunque no verifique, pero avisándolo: callarlo sería peor.
      const verification = await this.verifyProposal(proposalId);
      const target = await this.propuestas.objetivo(proposalId);

      let change: PlazaResultAnnouncement['change'];
      if (target.targetAction) {
        let where = 'norma';
        if (target.targetRuleId) {
          const rule = await this.codiceReader?.getRuleWithCurrent(target.targetRuleId);
          where = `norma ${rule?.reference ?? target.targetRuleId}`;
        } else if (target.proposedSectionId) {
          const section = await this.codiceReader?.getSectionById(target.proposedSectionId);
          where = section ? `sección ${section.number} · ${section.title}` : 'sección indicada';
        }
        change = {
          action: target.targetAction,
          where,
          body: target.proposedBody,
          bullets: target.proposedBullets
        };
      }

      await this.resultNotifier({
        proposalId,
        title: proposal.title,
        outcome: proposal.status,
        closeReason: proposal.closeReason,
        closedAt: proposal.closedAt ?? new Date(),
        si: tally.si,
        no: tally.no,
        participantes: tally.participantes,
        finalHash: proposal.finalHash,
        verified: verification.ok,
        verificationProblem: verification.problem,
        change
      });
      return true;
    } catch (error) {
      await this.propuestas.liberarAnuncio(proposalId);
      throw error;
    }
  }

  /** Reintenta los anuncios que no llegaron a salir. Lo llama el vigilante. */
  async announcePendingResults(): Promise<string[]> {
    const announced: string[] = [];
    for (const id of await this.propuestas.sinAnunciar()) {
      try {
        if (await this.announceResult(id)) announced.push(id);
      } catch (error) {
        console.error(`[PlazaService] No se pudo anunciar la votación ${id}:`, error);
      }
    }
    return announced;
  }

  /** Cierra las propuestas cuyo plazo ha vencido. Lo llama el vigilante. */
  async closeExpiredProposals(now = new Date()): Promise<string[]> {
    const expired = await this.propuestas.vencidas(now);
    const closed: string[] = [];
    for (const proposal of expired) {
      const didClose = await this.evaluateThresholds(proposal.id, now);
      if (didClose) closed.push(proposal.id);
    }
    return closed;
  }

  // ------------------------------------------------------------ Verificación

  /**
   * Verifica la integridad de una votación: recorre la cadena y cuadra el
   * número de votos con el de participantes.
   *
   * Es la misma comprobación que puede hacer cualquiera con el archivo público
   * descargado y el script de verificación.
   */
  async verifyProposal(proposalId: string): Promise<VerificationResult> {
    const entries = await this.votacion.registro(proposalId);
    const chain = verifyChain(entries);

    const result: VerificationResult = {
      ok: chain.ok,
      proposalId,
      entriesChecked: entries.length,
      problem: chain.problem,
      brokenAtSequence: chain.brokenAtSequence
    };
    if (!chain.ok) return result;

    const proposal = await this.propuestas.buscar(proposalId);

    // El enunciado no se puede haber editado después de convocar.
    const target = proposal ? await this.propuestas.objetivo(proposalId) : undefined;
    const contentProblem = problemaDelEnunciado(entries, proposal, target);
    if (contentProblem) {
      return { ...result, ok: false, contentTampered: true, problem: contentProblem };
    }

    const counts = computeTally(entries);

    // El estado de la propuesta (abierta, aprobada, rechazada) tiene que ser el
    // que dicta la cadena, y el resultado sellado el que dan los votos.
    const outcomeProblem = problemaDelResultado(proposal, entries, counts);
    if (outcomeProblem) {
      return { ...result, ok: false, outcomeTampered: true, problem: outcomeProblem };
    }

    const countProblem = problemaDelCuadre(counts, await this.votacion.participantes(proposalId));
    if (countProblem) {
      return { ...result, ok: false, countMismatch: true, problem: countProblem };
    }

    return result;
  }

  async verifyAllProposals(): Promise<VerificationResult[]> {
    const ids = await this.propuestas.ids();
    const results: VerificationResult[] = [];
    for (const id of ids) {
      results.push(await this.verifyProposal(id));
    }
    return results;
  }

  /** Archivo público de una votación cerrada (models/web/plaza/archivoPublico). */
  async getPublicRecord(proposalId: string) {
    const proposal = await this.propuestas.buscar(proposalId);
    comprobarPublicable(proposal);

    const entries = await this.votacion.registro(proposalId);
    const voters = await this.votacion.votantes(proposalId);
    const target = await this.propuestas.objetivo(proposalId);
    return archivoPublico(proposal, target, { entries, voters });
  }

  // --------------------------------------------------------------- Comentarios

  async addComment(proposalId: string, userId: string, body: string): Promise<ProposalCommentDto> {
    const text = body?.trim();
    if (!text) throw new Error('El comentario está vacío.');

    const proposal = await this.propuestas.buscar(proposalId);
    if (!proposal) throw new Error('La propuesta no existe.');

    return this.comentarios.comentar(proposalId, userId, text);
  }
}
