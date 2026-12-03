/** Un comentario de un hilo. */
export interface CommentDto {
  id: string;
  threadId: string;
  authorId: string;
  content: string;
  createdAt: Date;
}
