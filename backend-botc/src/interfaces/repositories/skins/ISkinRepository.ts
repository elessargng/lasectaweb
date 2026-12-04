import type { SkinDto } from '../../../dto/skins/SkinDto';

/** Las skins de la sala de juego. La definición llega ya validada y en JSON. */
export interface ISkinRepository {
  /** Todas, por nombre. */
  listar(): Promise<SkinDto[]>;
  buscar(id: number): Promise<SkinDto | null>;
  existeNombre(nombre: string, salvoId?: number): Promise<boolean>;
  /** Devuelve su id. */
  crear(nombre: string, definicion: string): Promise<number>;
  /** false si no existe. */
  actualizar(id: number, cambios: { nombre?: string; definicion?: string; publicada?: boolean }): Promise<boolean>;
  /** false si no existía. */
  borrar(id: number): Promise<boolean>;
}
