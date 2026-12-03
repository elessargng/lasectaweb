import { MemoriaThreadRepository } from '../../../repositories/memoria/web/hilos/MemoriaThreadRepository';
import type { IThreadRepository } from '../../../interfaces/repositories/web/hilos/IThreadRepository';
import type { ThreadDto } from '../../../dto/web/hilos/ThreadDto';
import type { CommentDto } from '../../../dto/web/hilos/CommentDto';
import { HiloModel } from '../../../models/web/hilos/HiloModel';

export class ThreadService {
  private readonly hilos: HiloModel;

  constructor(hilos: IThreadRepository = new MemoriaThreadRepository()) {
    this.hilos = new HiloModel(hilos);
  }

  async createThread(title: string, content: string, authorId: string): Promise<ThreadDto> {
    return this.hilos.abrir(title, content, authorId);
  }

  async getAllThreads(): Promise<ThreadDto[]> {
    return this.hilos.todos();
  }

  async addComment(threadId: string, content: string, authorId: string): Promise<CommentDto> {
    const saved = await this.hilos.comentar(threadId, content, authorId);
    if (!saved) throw new Error('Thread not found');
    return saved;
  }
}
