import type { ISkinRepository } from '../../interfaces/repositories/skins/ISkinRepository';
import type { SkinDto } from '../../dto/skins/SkinDto';

/** Las skins de la sala de juego, guardadas. La definición llega ya preparada (ver skins.ts). */
export class SkinModel {
  constructor(private readonly skins: ISkinRepository) {}

  /** Todas, por nombre. */
  todas(): Promise<SkinDto[]> {
    return this.skins.listar();
  }

  buscar(id: number): Promise<SkinDto | null> {
    return this.skins.buscar(id);
  }

  /** Si otra skin (no esa) ya se llama así. */
  nombreOcupado(nombre: string, salvoId?: number): Promise<boolean> {
    return this.skins.existeNombre(nombre, salvoId);
  }

  /** Su id. Nace sin publicar. */
  crear(nombre: string, definicion: string): Promise<number> {
    return this.skins.crear(nombre, definicion);
  }

  /** false si no existe. */
  cambiar(id: number, cambios: { nombre?: string; definicion?: string; publicada?: boolean }): Promise<boolean> {
    return this.skins.actualizar(id, cambios);
  }

  /** false si no existía. */
  borrar(id: number): Promise<boolean> {
    return this.skins.borrar(id);
  }
}
