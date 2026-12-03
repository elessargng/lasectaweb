/** Las copias locales de los iconos de los personajes (el resto no sabe si están en disco u otra cosa). */
export interface IIconoPersonajeRepository {
  /** Si ya hay un icono con ese nombre de archivo. */
  existe(archivo: string): boolean;
  /** Guarda el icono y devuelve su ruta pública. */
  guardar(archivo: string, datos: Buffer): string;
}
