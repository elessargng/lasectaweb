/** Las imágenes de la Biblioteca de la web, para elegir un fondo de la sala. */
export interface IImagenBibliotecaRepository {
  /**
   * Lee una imagen pública de la Biblioteca (como la vería alguien sin cuenta).
   * Rechaza, con el motivo en palabras para el usuario, si no existe, no es pública o no es una imagen.
   */
  leerPublica(versionId: string): Promise<Buffer>;
}
