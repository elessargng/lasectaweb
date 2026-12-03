import { BaseBDRepository } from '../../../BaseBDRepository';
import type { PartidaEnCursoDto } from '../../../../dto/botc/sala/PartidaEnCursoDto';
import type { IPartidaEnCursoRepository } from '../../../../interfaces/repositories/botc/sala/IPartidaEnCursoRepository';

/** La partida en curso en la base de datos (tabla sala_en_curso, una sola fila). Solo guarda y lee. */
export class PartidaEnCursoRepository extends BaseBDRepository implements IPartidaEnCursoRepository {
  async leer(): Promise<PartidaEnCursoDto | null> {
    const fila = await this.bd.una<{ version: number; datos: string }>('SELECT version, datos FROM sala_en_curso WHERE id = 1');
    return fila ? { version: fila.version, datos: JSON.parse(fila.datos) } : null;
  }

  async guardar({ version, datos }: PartidaEnCursoDto): Promise<void> {
    await this.bd.ejecutar(
      `INSERT INTO sala_en_curso (id, version, datos, actualizada) VALUES (1, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET version = excluded.version, datos = excluded.datos, actualizada = excluded.actualizada`,
      [version, JSON.stringify(datos), new Date().toISOString()],
    );
  }
}
