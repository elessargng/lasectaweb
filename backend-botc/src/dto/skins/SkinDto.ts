import type { DefinicionSkinDto } from './DefinicionSkinDto';

/**
 * Una skin de la sala de juego, como la ve la sala: su id (el nombre de su carpeta), su
 * nombre, si se puede usar (publicada) y lo que cambia, ya con lo que hereda de otras
 * (sin lo de serie, que la sala ya tiene) y con las rutas públicas de sus archivos.
 */
export interface SkinDto {
  id: string;
  nombre: string;
  publicada: boolean;
  actualizadaEn: string;
  definicion: DefinicionSkinDto;
}
