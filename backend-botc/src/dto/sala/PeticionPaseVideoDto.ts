import type { PermisosVideo } from '../../models/sala/video';

/** Lo que hace falta para firmar un pase de vídeo: a qué sala, quién (su id y su nombre) y qué puede emitir. */
export interface PeticionPaseVideoDto {
  sala: string;
  identidad: string;
  nombre: string;
  permisos: PermisosVideo;
}
