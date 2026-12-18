import { BaseBDRepository } from '../../BaseBDRepository';
import type { PartidaEnCursoDto } from '../../../dto/sala/PartidaEnCursoDto';
import type { IPartidaEnCursoRepository } from '../../../interfaces/repositories/sala/IPartidaEnCursoRepository';
import { SalaConsultas } from './SalaConsultas';

/** La partida en curso de cada sala en la base de datos (en la fila de su sala, tabla salas). Solo guarda y lee. */
export class PartidaEnCursoRepository extends BaseBDRepository implements IPartidaEnCursoRepository {
  private readonly consultas = new SalaConsultas();

  async leer(sala: string): Promise<PartidaEnCursoDto | null> {
    const fila = await this.unaDe<{ version: number; datos: string }>(this.consultas.partida(sala));
    return fila ? { version: fila.version, datos: JSON.parse(fila.datos) } : null;
  }

  async guardar(sala: string, { version, datos }: PartidaEnCursoDto): Promise<void> {
    await this.ejecutar(this.consultas.guardarPartida(sala, version, JSON.stringify(datos)));
  }
}
