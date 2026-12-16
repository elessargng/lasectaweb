import { BaseBDRepository } from '../../BaseBDRepository';
import type { SalaAbiertaDto } from '../../../dto/sala/SalaAbiertaDto';
import type { ISalaRepository } from '../../../interfaces/repositories/sala/ISalaRepository';
import { SalaConsultas } from './SalaConsultas';

/** Las salas abiertas en la base de datos (tabla salas). */
export class SalaRepository extends BaseBDRepository implements ISalaRepository {
  private readonly consultas = new SalaConsultas();

  todas(): Promise<SalaAbiertaDto[]> {
    const { sql, parametros } = this.consultas.todas();
    return this.bd.todas<SalaAbiertaDto>(sql, parametros);
  }

  async crear(sala: SalaAbiertaDto): Promise<void> {
    const { sql, parametros } = this.consultas.crear(sala);
    await this.bd.ejecutar(sql, parametros);
  }

  async borrar(nombre: string): Promise<void> {
    const { sql, parametros } = this.consultas.borrar(nombre);
    await this.bd.ejecutar(sql, parametros);
  }
}
