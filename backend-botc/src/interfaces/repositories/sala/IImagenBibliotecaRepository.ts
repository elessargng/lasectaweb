/** Las imágenes y los vídeos de la Biblioteca de la web, para elegir un fondo de la sala. */
export interface IImagenBibliotecaRepository {
  /**
   * Lee una imagen o un vídeo público de la Biblioteca (como lo vería alguien sin cuenta).
   * Rechaza, con el motivo en palabras para el usuario, si no existe, no es público o no es ni una cosa ni otra.
   */
  leerPublica(versionId: string): Promise<Buffer>;
}
