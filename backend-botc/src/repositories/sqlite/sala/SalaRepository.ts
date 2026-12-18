import { BaseBDRepository } from '../../BaseBDRepository';
import type { SalaAbiertaDto } from '../../../dto/sala/SalaAbiertaDto';
import type { ISalaRepository } from '../../../interfaces/repositories/sala/ISalaRepository';
import { SalaConsultas } from './SalaConsultas';

/** Las salas abiertas en la base de datos (tabla salas). */
export class SalaRepository extends BaseBDRepository implements ISalaRepository {
  private readonly consultas = new SalaConsultas();

  todas(): Promise<SalaAbiertaDto[]> {
    return this.todasDe<SalaAbiertaDto>(this.consultas.todas());
  }

  async crear(sala: SalaAbiertaDto): Promise<void> {
    await this.ejecutar(this.consultas.crear(sala));
  }

  async borrar(nombre: string): Promise<void> {
    await this.ejecutar(this.consultas.borrar(nombre));
  }
}
