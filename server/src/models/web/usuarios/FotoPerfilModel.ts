import type { IImagenRepository } from '@lasecta/backend-comun/interfaces/repositories/IImagenRepository';
import type { FormatoImagen } from '@lasecta/backend-comun/models/imagenes';

/** Las fotos de perfil se guardan por la hora en que se suben: avatars/AAAA/MM/DD/HH. */
export function coleccionDeFotosDePerfil(ahora: Date): string {
  const dos = (n: number) => String(n).padStart(2, '0');
  return ['avatars', ahora.getFullYear(), dos(ahora.getMonth() + 1), dos(ahora.getDate()), dos(ahora.getHours())].join('/');
}

/** Los archivos de las fotos de perfil que se suben (las ya comprobadas con FOTO_PERFIL). */
export class FotoPerfilModel {
  constructor(private readonly imagenes: IImagenRepository) {}

  /** Guarda la foto y devuelve su ruta pública. */
  guardar(formato: FormatoImagen, datos: Buffer, ahora = new Date()): string {
    return this.imagenes.guardar(coleccionDeFotosDePerfil(ahora), formato, datos);
  }
}
