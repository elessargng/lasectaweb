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
 * Las votaciones de La Plaza: propuestas, la urna (el registro sellado), el
 * censo (quién ha participado) y los comentarios.
 *
 * La urna y el censo nunca se consultan juntos: cruzarlos revelaría el voto de
 * cada cual, que es justo lo que el diseño evita.
 *
 * Las escrituras en la cadena reciben `encadenar`, la regla del modelo
 * (models/web/plaza/cadena) que sella la entrada siguiente a partir del último
 * eslabón: el repositorio la aplica dentro de su transacción, para que nadie se
 * cuele entre leer la cola y escribir.
 */
export interface IPlazaRepository {
  // Propuestas
  /** La guarda con su apertura, en una sola operación. */
  createProposal(nueva: NuevaPropuestaDto): Promise<ProposalDto>;
  findProposalById(id: string): Promise<ProposalDto | undefined>;
  listProposals(status?: string): Promise<ProposalListItemDto[]>;
  /** Las abiertas cuyo plazo ordinario ya ha vencido. */
  listExpiredOpenProposals(now: Date): Promise<ProposalDto[]>;
  listAllProposalIds(): Promise<string[]>;
  markFastTrackBlocked(proposalId: string): Promise<void>;

  // Urna
  getLedger(proposalId: string): Promise<LedgerEntryDto[]>;
  /** Apunta el voto en la urna y la participación en el censo, en una sola transacción; devuelve el id de la entrada. */
  recordVote(participacion: ParticipacionDto, encadenar: (cola: ColaCadenaDto) => LedgerEntryDto): Promise<{ entryId: string }>;
  /** El voto con esa huella de token de urna (solo mira la urna: no sabe de quién es). */
  findVoteByUrnaToken(proposalId: string, urnaTokenHash: string): Promise<VotoEnUrnaDto | undefined>;
  /** Añade una anulación a la cadena. El voto original no se borra. */
  recordAnnulment(proposalId: string, encadenar: (cola: ColaCadenaDto) => LedgerEntryDto): Promise<void>;
  /** Añade el cierre a la cadena y deja la propuesta con su resultado; devuelve la huella final. */
  closeProposal(proposalId: string, encadenar: (cola: ColaCadenaDto) => LedgerEntryDto): Promise<string>;

  // Censo
  hasParticipated(proposalId: string, userId: string): Promise<boolean>;
  /** ¿Tiene esta persona su voto anulado y pendiente de reemplazar? */
  hasPendingRevote(proposalId: string, userId: string): Promise<boolean>;
  /** Rehabilita a quien tenga esa huella de token de censo; false si no hay nadie. */
  releaseCensoTurn(proposalId: string, censoTokenHash: string): Promise<boolean>;
  countParticipants(proposalId: string): Promise<number>;
  /** Los nombres de quienes han votado, por orden alfabético (sin fechas). */
  listVoters(proposalId: string): Promise<string[]>;

  // Vínculo con el Códice
  getProposalTarget(proposalId: string): Promise<ProposalTargetDto>;
  markProposalApplied(proposalId: string): Promise<void>;
  /** Aprobadas que cambian el Códice y aún no se han aplicado. */
  listApprovedUnappliedProposals(): Promise<string[]>;
  /** Las que ya se aplicaron al Códice. */
  listAppliedProposalIds(): Promise<string[]>;

  // Anuncios
  /** Reserva el anuncio de una votación cerrada; false si ya estaba anunciada o reservada. */
  claimAnnouncement(proposalId: string): Promise<boolean>;
  releaseAnnouncement(proposalId: string): Promise<void>;
  listUnannouncedClosedProposalIds(): Promise<string[]>;

  // Comentarios
  addComment(comment: ProposalCommentDto): Promise<ProposalCommentDto>;
  listComments(proposalId: string): Promise<ProposalCommentDto[]>;
}
