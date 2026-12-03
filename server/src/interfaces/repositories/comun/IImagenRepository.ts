/**
 * Dónde se guardan las imágenes que se suben (avatares, fondos, fotos de los rituales…),
 * por colecciones («sala», «sala/fondos», «rituales/<id>»…). El resto no sabe si es disco u otra cosa.
 */
export interface IImagenRepository {
  /** Guarda la imagen con un nombre nuevo y devuelve su ruta pública. */
  guardar(coleccion: string, extension: string, datos: Buffer): string;
  /** Si la ruta pública es la de una imagen guardada aquí, en esa colección. */
  existe(coleccion: string, ruta: string): boolean;
  /** Borra la imagen de esa ruta pública, si es de esa colección (si no, nada). */
  borrar(coleccion: string, ruta: string): void;
}
