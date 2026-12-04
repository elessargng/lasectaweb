import type { CommentDto } from './CommentDto';

/** Un hilo de conversación, con sus comentarios. */
export interface ThreadDto {
  id: string;
  title: string;
  content: string;
  authorId: string;
  createdAt: Date;
  comments?: CommentDto[];
}
