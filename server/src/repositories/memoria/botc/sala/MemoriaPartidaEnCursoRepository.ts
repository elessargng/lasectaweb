import type { PartidaEnCursoDto } from '../../../../dto/botc/sala/PartidaEnCursoDto';
import type { IPartidaEnCursoRepository } from '../../../../interfaces/repositories/botc/sala/IPartidaEnCursoRepository';

/** La partida en curso en memoria (los tests): como si la base de datos sobreviviera al reinicio. */
export class MemoriaPartidaEnCursoRepository implements IPartidaEnCursoRepository {
  private guardada: { version: number; datos: string } | null = null;

  async leer(): Promise<PartidaEnCursoDto | null> {
    return this.guardada && { version: this.guardada.version, datos: JSON.parse(this.guardada.datos) };
  }

  async guardar({ version, datos }: PartidaEnCursoDto): Promise<void> {
    this.guardada = { version, datos: JSON.stringify(datos) };
  }
}
