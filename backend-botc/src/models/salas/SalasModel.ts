import type { SalaAbiertaDto } from '../../dto/sala/SalaAbiertaDto';
import type { ISalaRepository } from '../../interfaces/repositories/sala/ISalaRepository';

/** Las salas abiertas, apuntadas para volver a abrirlas tras un reinicio (cuáles valen, en nombreDeSala). */
export class SalasModel {
  constructor(private readonly salas: ISalaRepository) {}

  /** Las que había abiertas, la más antigua primero. */
  apuntadas(): Promise<SalaAbiertaDto[]> {
    return this.salas.todas();
  }

  async apuntar(nombre: string, creadaPor: string | null): Promise<SalaAbiertaDto> {
    const sala = { nombre, creadaPor, creada: new Date().toISOString() };
    await this.salas.crear(sala);
    return sala;
  }

  /** La borra, con su partida en curso. */
  borrar(nombre: string): Promise<void> {
    return this.salas.borrar(nombre);
  }
}
