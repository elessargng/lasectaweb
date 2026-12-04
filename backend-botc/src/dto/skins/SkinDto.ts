import type { DefinicionSkinDto } from './DefinicionSkinDto';

/** Una skin de la sala de juego: su nombre, si se puede usar (publicada) y lo que cambia. */
export interface SkinDto {
  id: number;
  nombre: string;
  publicada: boolean;
  actualizadaEn: string;
  definicion: DefinicionSkinDto;
}
