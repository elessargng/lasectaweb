import { urlApiWeb } from '../../../config/web';
import type { IImagenBibliotecaRepository } from '../../../interfaces/repositories/sala/IImagenBibliotecaRepository';

const NO_ESTA = 'Ese documento no está en la parte pública de la Biblioteca.';
const NO_VALE = 'Ese documento no es una imagen ni un vídeo.';

/**
 * Las imágenes y los vídeos de la Biblioteca, de la API de la web: se descargan sin sesión
 * (`GET /library/versions/:id/download`), así que solo llega lo que puede ver
 * alguien sin cuenta.
 */
export class ImagenBibliotecaRepository implements IImagenBibliotecaRepository {
  constructor(
    private readonly url: string = urlApiWeb(),
    private readonly hacerFetch: typeof fetch = fetch,
  ) {}

  async leerPublica(versionId: string): Promise<Buffer> {
    const respuesta = await this.descargar(versionId);
    if (!respuesta.ok) throw new Error(NO_ESTA);
    if (!/^(image|video)\//.test(respuesta.headers.get('content-type') ?? '')) throw new Error(NO_VALE);
    return Buffer.from(await respuesta.arrayBuffer());
  }

  private async descargar(versionId: string): Promise<Response> {
    try {
      return await this.hacerFetch(`${this.url}/library/versions/${encodeURIComponent(versionId)}/download?inline=true`);
    } catch {
      throw new Error('No se ha podido leer el documento de la Biblioteca.');
    }
  }
}
