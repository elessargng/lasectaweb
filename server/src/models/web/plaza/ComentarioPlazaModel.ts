import crypto from 'crypto';
import type { IPlazaRepository } from '../../../interfaces/repositories/web/plaza/IPlazaRepository';
import type { ProposalCommentDto } from '../../../dto/web/plaza/ProposalCommentDto';

/** Los comentarios de una propuesta: debate público y con nombre. */
export class ComentarioPlazaModel {
  constructor(private readonly plaza: IPlazaRepository) {}

  comentar(proposalId: string, userId: string, texto: string): Promise<ProposalCommentDto> {
    return this.plaza.addComment({ id: crypto.randomUUID(), proposalId, userId, body: texto, createdAt: new Date() });
  }

  deLaPropuesta(proposalId: string): Promise<ProposalCommentDto[]> {
    return this.plaza.listComments(proposalId);
  }
}
