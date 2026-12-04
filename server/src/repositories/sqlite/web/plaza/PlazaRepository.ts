import { BaseBDRepository } from '../../../BaseBDRepository';
import type { IConexionBD } from '@lasecta/backend-comun/interfaces/database/IConexionBD';
import type { IPlazaRepository } from '../../../../interfaces/repositories/web/plaza/IPlazaRepository';
import type { ProposalDto } from '../../../../dto/web/plaza/ProposalDto';
import type { ProposalListItemDto } from '../../../../dto/web/plaza/ProposalListItemDto';
import type { ProposalTargetDto } from '../../../../dto/web/plaza/ProposalTargetDto';
import type { ProposalCommentDto } from '../../../../dto/web/plaza/ProposalCommentDto';
import type { LedgerEntryDto } from '../../../../dto/web/plaza/LedgerEntryDto';
import type { ColaCadenaDto } from '../../../../dto/web/plaza/ColaCadenaDto';
import type { NuevaPropuestaDto } from '../../../../dto/web/plaza/NuevaPropuestaDto';
import type { ParticipacionDto } from '../../../../dto/web/plaza/ParticipacionDto';
import type { VotoEnUrnaDto } from '../../../../dto/web/plaza/VotoEnUrnaDto';

/**
 * Acceso a datos de La Plaza.
 *
 * Regla que no se debe romper al tocar este fichero: plaza_ledger y
 * plaza_participation nunca se consultan juntas en una misma query. La
 * participación responde "¿ya votó esta persona?" y el registro responde "¿qué
 * se votó?"; cruzarlas revelaría el voto de cada cual, que es precisamente lo
 * que el diseño evita.
 *
 * Las huellas no se calculan aquí: cada entrada llega sellada por la regla del
 * modelo (models/web/plaza/cadena), que se aplica dentro de la transacción sobre el
 * último eslabón.
 */
export class PlazaRepository extends BaseBDRepository implements IPlazaRepository {
  // ---------------------------------------------------------------- Propuestas

  async createProposal(nueva: NuevaPropuestaDto): Promise<ProposalDto> {
    const { proposal, target, opening } = nueva;
    await this.bd.transaccion(async (bd) => {
      await bd.ejecutar(
        `INSERT INTO plaza_proposals
           (id, authorId, title, description, kind, mode, status, createdAt, deadlineAt, fastTrackBlocked,
            targetRuleId, targetAction, proposedBody, proposedBullets, proposedSectionId)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?)`,
        [
          proposal.id,
          proposal.authorId,
          proposal.title,
          proposal.description,
          proposal.kind,
          proposal.mode,
          proposal.status,
          proposal.createdAt.toISOString(),
          proposal.deadlineAt.toISOString(),
          target?.targetRuleId ?? null,
          target?.targetAction ?? null,
          target?.proposedBody ?? null,
          target?.proposedBullets ? JSON.stringify(target.proposedBullets) : null,
          target?.proposedSectionId ?? null
        ]
      );
      await this.insertarEntrada(bd, opening);
    });

    return proposal;
  }

  async findProposalById(id: string): Promise<ProposalDto | undefined> {
    const row = await this.bd.una<any>('SELECT * FROM plaza_proposals WHERE id = ?', [id]);
    return row ? this.mapProposal(row) : undefined;
  }

  async listProposals(status?: string): Promise<ProposalListItemDto[]> {
    const rows = await this.bd.todas<any>(
      `SELECT p.*, u.username AS authorUsername,
              (SELECT COUNT(*) FROM plaza_comments c WHERE c.proposalId = p.id) AS commentCount,
              r.reference AS targetReference
       FROM plaza_proposals p
       JOIN users u ON p.authorId = u.id
       LEFT JOIN codice_rules r ON p.targetRuleId = r.id
       ${status ? 'WHERE p.status = ?' : ''}
       ORDER BY p.createdAt DESC`,
      status ? [status] : []
    );
    return rows.map((row) => ({
      ...this.mapProposal(row),
      authorUsername: row.authorUsername,
      commentCount: row.commentCount ?? 0,
      targetAction: row.targetAction ?? undefined,
      targetReference: row.targetReference ?? undefined
    }));
  }

  /** Propuestas abiertas cuyo plazo ordinario ya ha vencido. */
  async listExpiredOpenProposals(now: Date): Promise<ProposalDto[]> {
    const rows = await this.bd.todas<any>(
      `SELECT * FROM plaza_proposals WHERE status = 'abierta' AND deadlineAt <= ?`,
      [now.toISOString()]
    );
    return rows.map((row) => this.mapProposal(row));
  }

  async listAllProposalIds(): Promise<string[]> {
    const rows = await this.bd.todas<any>('SELECT id FROM plaza_proposals');
    return rows.map((r) => r.id);
  }

  async markFastTrackBlocked(proposalId: string): Promise<void> {
    await this.bd.ejecutar('UPDATE plaza_proposals SET fastTrackBlocked = 1 WHERE id = ?', [proposalId]);
  }

  // ------------------------------------------------------------------ Registro

  async getLedger(proposalId: string): Promise<LedgerEntryDto[]> {
    const rows = await this.bd.todas<any>(
      'SELECT * FROM plaza_ledger WHERE proposalId = ? ORDER BY sequence ASC',
      [proposalId]
    );
    return rows.map((row) => this.mapLedgerEntry(row));
  }

  async hasParticipated(proposalId: string, userId: string): Promise<boolean> {
    const row = await this.bd.una<any>(
      'SELECT 1 FROM plaza_participation WHERE proposalId = ? AND userId = ?',
      [proposalId, userId]
    );
    return !!row;
  }

  /** ¿Tiene esta persona su voto anulado y pendiente de reemplazar? */
  async hasPendingRevote(proposalId: string, userId: string): Promise<boolean> {
    const row = await this.bd.una<any>(
      'SELECT voteAnnulled FROM plaza_participation WHERE proposalId = ? AND userId = ?',
      [proposalId, userId]
    );
    return row?.voteAnnulled === 1;
  }

  /**
   * Rehabilita en el CENSO a quien presente su token de censo (llega su huella).
   *
   * Esta es la segunda mitad de la anulación, y va deliberadamente por separado:
   * solo toca plaza_participation, no sabe qué voto se destruyó en la urna, y
   * únicamente puede marcar la fila cuya huella coincide con el token. Por eso
   * un sello ajeno permite destruir un voto pero no apropiarse del turno.
   *
   * Devuelve false si el token no corresponde a ninguna participación.
   */
  async releaseCensoTurn(proposalId: string, censoTokenHash: string): Promise<boolean> {
    const result = await this.bd.ejecutar(
      `UPDATE plaza_participation
          SET voteAnnulled = 1
        WHERE proposalId = ? AND censoTokenHash = ?`,
      [proposalId, censoTokenHash]
    );
    return result.cambios > 0;
  }

  /**
   * Registra un voto: añade la entrada a la cadena y deja constancia de la
   * participación, en una sola transacción.
   *
   * `isRevote` indica que sustituye a un voto anulado de la misma persona; en
   * ese caso la participación ya existe y no se vuelve a insertar.
   */
  async recordVote(participacion: ParticipacionDto, encadenar: (cola: ColaCadenaDto) => LedgerEntryDto): Promise<{ entryId: string }> {
    const { proposalId, userId, censoTokenHash } = participacion;
    return this.bd.transaccion(async (bd) => {
      const entrada = encadenar(await this.cola(bd, proposalId));
      await this.insertarEntrada(bd, entrada);

      if (participacion.isRevote) {
        // El voto vuelve a estar vigente y el sello es nuevo: se sustituye la
        // huella de censo y se limpia la marca de anulación.
        await bd.ejecutar(
          `UPDATE plaza_participation
              SET censoTokenHash = ?, voteAnnulled = 0
            WHERE proposalId = ? AND userId = ?`,
          [censoTokenHash, proposalId, userId]
        );
      } else {
        await bd.ejecutar(
          `INSERT INTO plaza_participation (proposalId, userId, votedAt, censoTokenHash)
           VALUES (?, ?, ?, ?)`,
          [proposalId, userId, participacion.votedAt.toISOString(), censoTokenHash]
        );
      }

      return { entryId: entrada.id };
    });
  }

  /**
   * Busca en la URNA el voto que corresponde a la huella de un token.
   *
   * Solo consulta plaza_ledger: no sabe ni puede saber de quién es el voto.
   */
  async findVoteByUrnaToken(proposalId: string, urnaTokenHash: string): Promise<VotoEnUrnaDto | undefined> {
    const row = await this.bd.una<any>(
      'SELECT * FROM plaza_ledger WHERE proposalId = ? AND urnaTokenHash = ?',
      [proposalId, urnaTokenHash]
    );
    if (!row) return undefined;

    const annulment = await this.bd.una<any>(
      `SELECT 1 FROM plaza_ledger WHERE proposalId = ? AND kind = 'anulacion' AND refId = ?`,
      [proposalId, row.id]
    );

    return { entry: this.mapLedgerEntry(row), annulled: !!annulment };
  }

  /**
   * Añade una anulación a la cadena. El voto original no se borra.
   *
   * Solo toca la urna. Devolver el turno de voto es una operación distinta
   * (releaseCensoTurn) que se hace contra el censo y con otro token, para que el
   * servidor no pueda relacionar ambas.
   */
  async recordAnnulment(proposalId: string, encadenar: (cola: ColaCadenaDto) => LedgerEntryDto): Promise<void> {
    await this.bd.transaccion(async (bd) => {
      await this.insertarEntrada(bd, encadenar(await this.cola(bd, proposalId)));
    });
  }

  /**
   * Cierra la votación: añade la entrada de cierre a la cadena (con el
   * resultado en choice y el motivo) y guarda su huella como huella final.
   */
  async closeProposal(proposalId: string, encadenar: (cola: ColaCadenaDto) => LedgerEntryDto): Promise<string> {
    return this.bd.transaccion(async (bd) => {
      const cierre = encadenar(await this.cola(bd, proposalId));
      await this.insertarEntrada(bd, cierre);

      await bd.ejecutar(
        `UPDATE plaza_proposals
            SET status = ?, closedAt = ?, closeReason = ?, finalHash = ?
          WHERE id = ?`,
        [cierre.choice, cierre.createdAt.toISOString(), cierre.closeReason, cierre.hash, proposalId]
      );

      return cierre.hash;
    });
  }

  /** El último eslabón de la cadena de una propuesta. */
  private async cola(bd: IConexionBD, proposalId: string): Promise<ColaCadenaDto> {
    const tail = await bd.una<ColaCadenaDto>(
      'SELECT sequence, hash FROM plaza_ledger WHERE proposalId = ? ORDER BY sequence DESC LIMIT 1',
      [proposalId]
    );
    if (!tail) throw new Error(`La propuesta ${proposalId} no tiene entrada de apertura.`);
    return tail;
  }

  private async insertarEntrada(bd: IConexionBD, e: LedgerEntryDto): Promise<void> {
    await bd.ejecutar(
      `INSERT INTO plaza_ledger
         (id, proposalId, sequence, kind, choice, refId, closeReason, isRevote, urnaTokenHash, contentHash,
          createdAt, prevHash, hash)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        e.id,
        e.proposalId,
        e.sequence,
        e.kind,
        e.choice ?? null,
        e.refId ?? null,
        e.closeReason ?? null,
        e.isRevote ? 1 : 0,
        e.urnaTokenHash ?? null,
        e.contentHash ?? null,
        e.createdAt.toISOString(),
        e.prevHash,
        e.hash
      ]
    );
  }

  // -------------------------------------------------------------- Participación

  async countParticipants(proposalId: string): Promise<number> {
    const row = await this.bd.una<any>(
      'SELECT COUNT(*) AS count FROM plaza_participation WHERE proposalId = ?',
      [proposalId]
    );
    return row?.count ?? 0;
  }

  /**
   * Lista de votantes para publicar al cerrar.
   *
   * Se ordena por nombre y NO se devuelve la fecha: ordenar por fecha daría un
   * orden de participación correlacionable con el de las entradas del registro.
   */
  async listVoters(proposalId: string): Promise<string[]> {
    const rows = await this.bd.todas<any>(
      `SELECT u.username
         FROM plaza_participation p
         JOIN users u ON p.userId = u.id
        WHERE p.proposalId = ?
        ORDER BY u.username COLLATE NOCASE ASC`,
      [proposalId]
    );
    return rows.map((r) => r.username);
  }

  // ------------------------------------------------------- Vínculo con el Códice

  /** Qué pretende cambiar esta propuesta en el Códice, si es que cambia algo. */
  async getProposalTarget(proposalId: string): Promise<ProposalTargetDto> {
    const row = await this.bd.una<any>(
      `SELECT targetRuleId, targetAction, proposedBody, proposedBullets, proposedSectionId, appliedAt
         FROM plaza_proposals WHERE id = ?`,
      [proposalId]
    );
    if (!row) return {};

    let bullets: string[] | undefined;
    if (row.proposedBullets) {
      try {
        const parsed = JSON.parse(row.proposedBullets);
        bullets = Array.isArray(parsed) ? parsed : undefined;
      } catch {
        bullets = undefined;
      }
    }

    return {
      targetRuleId: row.targetRuleId ?? undefined,
      targetAction: row.targetAction ?? undefined,
      proposedBody: row.proposedBody ?? undefined,
      proposedBullets: bullets,
      proposedSectionId: row.proposedSectionId ?? undefined,
      appliedAt: row.appliedAt ? new Date(row.appliedAt) : undefined
    };
  }

  async markProposalApplied(proposalId: string): Promise<void> {
    await this.bd.ejecutar('UPDATE plaza_proposals SET appliedAt = ? WHERE id = ?', [
      new Date().toISOString(),
      proposalId
    ]);
  }

  /**
   * Votaciones aprobadas que cambian el Códice y todavía no se han aplicado.
   * El vigilante las procesa, para que ningún cierre quede sin efecto.
   */
  async listApprovedUnappliedProposals(): Promise<string[]> {
    const rows = await this.bd.todas<any>(
      `SELECT id FROM plaza_proposals
        WHERE status = 'aprobada' AND targetAction IS NOT NULL AND appliedAt IS NULL
        ORDER BY closedAt ASC`
    );
    return rows.map((r) => r.id);
  }

  /**
   * Votaciones aprobadas que ya se aplicaron al Códice. La verificación del
   * Códice comprueba que cada una dejó su rastro: si alguien borrara la versión
   * que aprobó una votación, la norma volvería al texto anterior sin romper su
   * cadena, y solo este cruce lo delata.
   */
  async listAppliedProposalIds(): Promise<string[]> {
    const rows = await this.bd.todas<any>(
      `SELECT id FROM plaza_proposals
        WHERE targetAction IS NOT NULL AND appliedAt IS NOT NULL
        ORDER BY closedAt ASC`
    );
    return rows.map((r) => r.id);
  }

  // ----------------------------------------------------------------- Anuncios

  /**
   * Reserva el anuncio del resultado de una votación cerrada. Devuelve false si
   * ya estaba anunciada o reservada, para que el correo no salga dos veces
   * aunque el cierre y el vigilante coincidan.
   */
  async claimAnnouncement(proposalId: string): Promise<boolean> {
    const result = await this.bd.ejecutar(
      `UPDATE plaza_proposals SET announcedAt = ?
        WHERE id = ? AND announcedAt IS NULL AND status != 'abierta'`,
      [new Date().toISOString(), proposalId]
    );
    return result.cambios > 0;
  }

  /** Deshace la reserva si el envío falló, para que se reintente. */
  async releaseAnnouncement(proposalId: string): Promise<void> {
    await this.bd.ejecutar('UPDATE plaza_proposals SET announcedAt = NULL WHERE id = ?', [proposalId]);
  }

  async listUnannouncedClosedProposalIds(): Promise<string[]> {
    const rows = await this.bd.todas<any>(
      `SELECT id FROM plaza_proposals
        WHERE status != 'abierta' AND announcedAt IS NULL
        ORDER BY closedAt ASC`
    );
    return rows.map((r) => r.id);
  }

  // ---------------------------------------------------------------- Comentarios

  async addComment(comment: ProposalCommentDto): Promise<ProposalCommentDto> {
    await this.bd.ejecutar(
      'INSERT INTO plaza_comments (id, proposalId, userId, body, createdAt) VALUES (?, ?, ?, ?, ?)',
      [
        comment.id,
        comment.proposalId,
        comment.userId,
        comment.body,
        comment.createdAt.toISOString()
      ]
    );
    return comment;
  }

  async listComments(proposalId: string): Promise<ProposalCommentDto[]> {
    const rows = await this.bd.todas<any>(
      `SELECT c.*, u.username
         FROM plaza_comments c
         JOIN users u ON c.userId = u.id
        WHERE c.proposalId = ?
        ORDER BY c.createdAt ASC`,
      [proposalId]
    );
    return rows.map((row) => ({
      id: row.id,
      proposalId: row.proposalId,
      userId: row.userId,
      username: row.username,
      body: row.body,
      createdAt: new Date(row.createdAt)
    }));
  }

  // -------------------------------------------------------------------- Mapeo

  private mapProposal(row: any): ProposalDto {
    return {
      id: row.id,
      authorId: row.authorId,
      title: row.title,
      description: row.description,
      kind: row.kind,
      mode: row.mode,
      status: row.status,
      createdAt: new Date(row.createdAt),
      deadlineAt: new Date(row.deadlineAt),
      closedAt: row.closedAt ? new Date(row.closedAt) : undefined,
      closeReason: row.closeReason ?? undefined,
      finalHash: row.finalHash ?? undefined,
      fastTrackBlocked: !!row.fastTrackBlocked
    };
  }

  private mapLedgerEntry(row: any): LedgerEntryDto {
    return {
      id: row.id,
      proposalId: row.proposalId,
      sequence: row.sequence,
      kind: row.kind,
      choice: row.choice ?? undefined,
      refId: row.refId ?? undefined,
      closeReason: row.closeReason ?? undefined,
      isRevote: !!row.isRevote,
      urnaTokenHash: row.urnaTokenHash ?? undefined,
      contentHash: row.contentHash ?? undefined,
      createdAt: new Date(row.createdAt),
      prevHash: row.prevHash,
      hash: row.hash
    };
  }
}
