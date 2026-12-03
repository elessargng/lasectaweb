import type { IThreadRepository } from '../../../../interfaces/repositories/web/hilos/IThreadRepository';
import type { ThreadDto } from '../../../../dto/web/hilos/ThreadDto';
import type { CommentDto } from '../../../../dto/web/hilos/CommentDto';

/** Los hilos en memoria: se pierden al reiniciar el servidor. */
export class MemoriaThreadRepository implements IThreadRepository {
  private threads: ThreadDto[] = [];

  async create(thread: ThreadDto): Promise<ThreadDto> {
    this.threads.push(thread);
    return thread;
  }

  async findAll(): Promise<ThreadDto[]> {
    return this.threads;
  }

  async findById(id: string): Promise<ThreadDto | undefined> {
    return this.threads.find(t => t.id === id);
  }

  async addComment(threadId: string, comment: CommentDto): Promise<CommentDto | undefined> {
    const thread = await this.findById(threadId);
    if (!thread) return undefined;
    if (!thread.comments) thread.comments = [];
    thread.comments.push(comment);
    return comment;
  }
}
