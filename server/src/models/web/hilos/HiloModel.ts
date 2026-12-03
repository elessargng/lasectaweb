import type { IThreadRepository } from '../../../interfaces/repositories/web/hilos/IThreadRepository';
import type { ThreadDto } from '../../../dto/web/hilos/ThreadDto';
import type { CommentDto } from '../../../dto/web/hilos/CommentDto';

/** Los hilos de conversación: abrirlos, verlos y comentarlos. */
export class HiloModel {
  constructor(private readonly hilos: IThreadRepository) {}

  abrir(title: string, content: string, authorId: string): Promise<ThreadDto> {
    return this.hilos.create({ id: Date.now().toString(), title, content, authorId, createdAt: new Date(), comments: [] });
  }

  todos(): Promise<ThreadDto[]> {
    return this.hilos.findAll();
  }

  /** El comentario guardado; undefined si el hilo no existe. */
  comentar(threadId: string, content: string, authorId: string): Promise<CommentDto | undefined> {
    return this.hilos.addComment(threadId, { id: Date.now().toString(), threadId, content, authorId, createdAt: new Date() });
  }
}
