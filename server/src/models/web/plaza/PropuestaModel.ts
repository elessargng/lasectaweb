import type { IPlazaRepository } from '../../../interfaces/repositories/web/plaza/IPlazaRepository';
import type { ProposalDto } from '../../../dto/web/plaza/ProposalDto';
import type { ProposalListItemDto } from '../../../dto/web/plaza/ProposalListItemDto';
import type { ProposalTargetDto } from '../../../dto/web/plaza/ProposalTargetDto';
import { apertura } from './cadena';

/** Las propuestas de La Plaza: convocarlas, su estado, lo que cambian en el Códice y su anuncio. */
export class PropuestaModel {
  constructor(private readonly plaza: IPlazaRepository) {}

  /** La guarda con su apertura sellada: desde ahora, su enunciado no se puede tocar. */
  convocar(propuesta: ProposalDto, objetivo?: ProposalTargetDto): Promise<ProposalDto> {
    return this.plaza.createProposal({ proposal: propuesta, target: objetivo, opening: apertura(propuesta, objetivo) });
  }

  buscar(id: string): Promise<ProposalDto | undefined> {
    return this.plaza.findProposalById(id);
  }

  listar(estado?: string): Promise<ProposalListItemDto[]> {
    return this.plaza.listProposals(estado);
  }

  /** Las abiertas cuyo plazo ordinario ya ha vencido. */
  vencidas(ahora: Date): Promise<ProposalDto[]> {
    return this.plaza.listExpiredOpenProposals(ahora);
  }

  ids(): Promise<string[]> {
    return this.plaza.listAllProposalIds();
  }

  /** Le cierra la vía rápida, para siempre. */
  bloquearViaRapida(id: string): Promise<void> {
    return this.plaza.markFastTrackBlocked(id);
  }

  /** Qué pretende cambiar en el Códice, si cambia algo. */
  objetivo(id: string): Promise<ProposalTargetDto> {
    return this.plaza.getProposalTarget(id);
  }

  marcarAplicada(id: string): Promise<void> {
    return this.plaza.markProposalApplied(id);
  }

  /** Aprobadas que cambian el Códice y aún no se han aplicado. */
  aprobadasSinAplicar(): Promise<string[]> {
    return this.plaza.listApprovedUnappliedProposals();
  }

  aplicadas(): Promise<string[]> {
    return this.plaza.listAppliedProposalIds();
  }

  /** Reserva su anuncio; false si ya estaba anunciada o reservada (así el correo no sale dos veces). */
  reservarAnuncio(id: string): Promise<boolean> {
    return this.plaza.claimAnnouncement(id);
  }

  /** Deshace la reserva si el envío falló, para que se reintente. */
  liberarAnuncio(id: string): Promise<void> {
    return this.plaza.releaseAnnouncement(id);
  }

  sinAnunciar(): Promise<string[]> {
    return this.plaza.listUnannouncedClosedProposalIds();
  }
}
