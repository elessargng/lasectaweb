import type { IPlazaRepository } from '../../../interfaces/repositories/web/plaza/IPlazaRepository';
import type { LedgerEntryDto } from '../../../dto/web/plaza/LedgerEntryDto';
import type { NuevoVotoDto } from '../../../dto/web/plaza/NuevoVotoDto';
import type { VotoEnUrnaDto } from '../../../dto/web/plaza/VotoEnUrnaDto';
import type { CloseReason } from './plaza';
import { deriveTokens, hashToken } from './ledger';
import { diaDeParticipacion, entradaDeAnulacion, entradaDeCierre, entradaDeVoto } from './cadena';

/**
 * La votación de una propuesta: la urna (la cadena sellada) y el censo (quién
 * ha participado), que nunca se cruzan.
 */
export class VotacionModel {
  constructor(private readonly plaza: IPlazaRepository) {}

  /** La cadena completa, de la apertura al último eslabón. */
  registro(proposalId: string): Promise<LedgerEntryDto[]> {
    return this.plaza.getLedger(proposalId);
  }

  /**
   * Emite un voto: va a la urna con la huella de su token de urna, y al censo
   * con la de su token de censo, los dos derivados del sello. El sello en claro
   * no se guarda: lo genera y lo guarda quien vota.
   */
  votar(voto: NuevoVotoDto): Promise<{ entryId: string }> {
    const tokens = deriveTokens(voto.seal);
    const ahora = new Date();
    const urna = { proposalId: voto.proposalId, choice: voto.choice, isRevote: voto.isRevote, urnaTokenHash: hashToken(tokens.urna) };
    return this.plaza.recordVote(
      {
        proposalId: voto.proposalId,
        userId: voto.userId,
        isRevote: voto.isRevote,
        censoTokenHash: hashToken(tokens.censo),
        votedAt: diaDeParticipacion(ahora),
      },
      entradaDeVoto(urna, ahora),
    );
  }

  /** El voto de la urna que corresponde a un token de urna (sin saber de quién es). */
  buscarVoto(proposalId: string, urnaToken: string): Promise<VotoEnUrnaDto | undefined> {
    return this.plaza.findVoteByUrnaToken(proposalId, hashToken(urnaToken));
  }

  /** Anula un voto en la urna. Devolver el turno va aparte (devolverTurno), con el otro token. */
  anular(proposalId: string, voteEntryId: string): Promise<void> {
    return this.plaza.recordAnnulment(proposalId, entradaDeAnulacion(proposalId, voteEntryId));
  }

  /** Cierra la votación con su resultado; devuelve la huella final. */
  cerrar(proposalId: string, cierre: { reason: CloseReason; approved: boolean }): Promise<string> {
    return this.plaza.closeProposal(proposalId, entradaDeCierre(proposalId, cierre));
  }

  haParticipado(proposalId: string, userId: string): Promise<boolean> {
    return this.plaza.hasParticipated(proposalId, userId);
  }

  /** ¿Tiene su voto anulado y pendiente de reemplazar? */
  puedeRevotar(proposalId: string, userId: string): Promise<boolean> {
    return this.plaza.hasPendingRevote(proposalId, userId);
  }

  /** Devuelve el turno a quien presente su token de censo; false si no es de nadie. */
  devolverTurno(proposalId: string, censoToken: string): Promise<boolean> {
    return this.plaza.releaseCensoTurn(proposalId, hashToken(censoToken));
  }

  participantes(proposalId: string): Promise<number> {
    return this.plaza.countParticipants(proposalId);
  }

  /** Los nombres de quienes votaron, por orden alfabético. */
  votantes(proposalId: string): Promise<string[]> {
    return this.plaza.listVoters(proposalId);
  }
}
