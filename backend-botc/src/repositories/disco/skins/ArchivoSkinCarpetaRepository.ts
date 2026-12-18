import { randomUUID } from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import type { IArchivoSkinRepository } from '../../../interfaces/repositories/skins/IArchivoSkinRepository';
import { BaseSkinCarpetaRepository, SUBIDOS, YML } from './BaseSkinCarpetaRepository';

/** Los archivos de las skins del gestor, en su carpeta: los subidos (aparte hasta que se guarda la skin) y los suyos. */
export class ArchivoSkinCarpetaRepository extends BaseSkinCarpetaRepository implements IArchivoSkinRepository {
  async subir(id: string, datos: Buffer, extension: string): Promise<string> {
    const ruta = `${SUBIDOS}/${randomUUID()}.${extension}`;
    const destino = await this.dentroDeLocal(id, ruta);
    await fs.mkdir(path.dirname(destino), { recursive: true });
    await fs.writeFile(destino, datos);
    return ruta;
  }

  async moverArchivo(id: string, de: string, a: string): Promise<void> {
    const origen = await this.dentroDeLocal(id, de);
    const destino = await this.dentroDeLocal(id, a);
    await fs.mkdir(path.dirname(destino), { recursive: true });
    await fs.rename(origen, destino);
    await this.sinCarpetasVacias(id, origen);
  }

  /** Su skin.yml no: es la skin. */
  async borrarArchivo(id: string, ruta: string): Promise<void> {
    const destino = await this.dentroDeLocal(id, ruta);
    if (path.basename(destino) === YML && path.dirname(destino) === path.resolve(this.carpetaLocal, id)) throw new Error('Ese archivo no es de la skin.');
    await fs.rm(destino, { force: true });
    await this.sinCarpetasVacias(id, destino);
  }

  /** Quita las carpetas que se han quedado vacías entre ese archivo y la carpeta de la skin. */
  private async sinCarpetasVacias(id: string, archivo: string): Promise<void> {
    const raiz = path.resolve(this.carpetaLocal, id);
    for (let carpeta = path.dirname(archivo); carpeta !== raiz && carpeta.startsWith(raiz); carpeta = path.dirname(carpeta)) {
      if ((await fs.readdir(carpeta).catch(() => ['?'])).length) break;
      await fs.rmdir(carpeta).catch(() => {});
    }
  }
}
