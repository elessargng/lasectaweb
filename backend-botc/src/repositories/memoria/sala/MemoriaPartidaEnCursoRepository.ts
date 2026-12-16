import type { PartidaEnCursoDto } from '../../../dto/sala/PartidaEnCursoDto';
import type { IPartidaEnCursoRepository } from '../../../interfaces/repositories/sala/IPartidaEnCursoRepository';

/** La partida en curso de cada sala en memoria (los tests): como si la base de datos sobreviviera al reinicio. */
export class MemoriaPartidaEnCursoRepository implements IPartidaEnCursoRepository {
  private readonly guardadas = new Map<string, { version: number; datos: string }>();

  async leer(sala: string): Promise<PartidaEnCursoDto | null> {
    const guardada = this.guardadas.get(sala);
    return guardada ? { version: guardada.version, datos: JSON.parse(guardada.datos) } : null;
  }

  async guardar(sala: string, { version, datos }: PartidaEnCursoDto): Promise<void> {
    this.guardadas.set(sala, { version, datos: JSON.stringify(datos) });
  }
}
