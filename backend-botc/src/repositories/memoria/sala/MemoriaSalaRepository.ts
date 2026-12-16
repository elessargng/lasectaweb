import type { SalaAbiertaDto } from '../../../dto/sala/SalaAbiertaDto';
import type { ISalaRepository } from '../../../interfaces/repositories/sala/ISalaRepository';

/** Las salas abiertas en memoria (los tests): como si la base de datos sobreviviera al reinicio. */
export class MemoriaSalaRepository implements ISalaRepository {
  private readonly salas = new Map<string, SalaAbiertaDto>();

  async todas(): Promise<SalaAbiertaDto[]> {
    return [...this.salas.values()];
  }

  async crear(sala: SalaAbiertaDto): Promise<void> {
    this.salas.set(sala.nombre, sala);
  }

  async borrar(nombre: string): Promise<void> {
    this.salas.delete(nombre);
  }
}
