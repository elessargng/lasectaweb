/** Comentario en una propuesta. Público y con nombre: es debate, no voto. */
export interface ProposalCommentDto {
  id: string;
  proposalId: string;
  userId: string;
  username?: string;
  body: string;
  createdAt: Date;
}
