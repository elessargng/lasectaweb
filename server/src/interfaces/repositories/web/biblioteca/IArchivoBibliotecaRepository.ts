/** Los archivos de los documentos de La Biblioteca (los sube el middleware de subida, con su nombre). */
export interface IArchivoBibliotecaRepository {
  /** Dónde está el archivo con ese nombre, para descargarlo, o null si no está. */
  buscar(nombre: string): string | null;
  /** Lo borra, si está. */
  borrar(nombre: string): void;
}
