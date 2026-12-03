import type { ThreadDto } from '../../../../dto/web/hilos/ThreadDto';
import type { CommentDto } from '../../../../dto/web/hilos/CommentDto';

/** Los hilos de conversación y sus comentarios. */
export interface IThreadRepository {
  create(thread: ThreadDto): Promise<ThreadDto>;
  findAll(): Promise<ThreadDto[]>;
  findById(id: string): Promise<ThreadDto | undefined>;
  /** Lo añade al hilo; undefined si el hilo no existe. */
  addComment(threadId: string, comment: CommentDto): Promise<CommentDto | undefined>;
}
