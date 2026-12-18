import fs from 'fs/promises';
import path from 'path';
import { leerConfigSkins } from '../../../config/skins';

/** Lo que guarda cada skin, en su carpeta. */
export const YML = 'skin.yml';
/** Donde esperan los archivos subidos hasta que se guarda la skin. */
export const SUBIDOS = '.pendiente';
/** El nombre de la carpeta de una skin (lo demás que haya en las carpetas de skins se ignora). */
export const ID = /^[a-z0-9][a-z0-9-]{0,59}$/;

/** Una skin del repositorio: no se puede cambiar. */
export class SkinDelRepoError extends Error {}

/**
 * La base de los repositorios de las skins en carpetas: las del repositorio (solo se
 * leen) y las del gestor (se leen y se escriben). No es un repositorio: sabe dónde
 * está cada una y que nunca se escribe fuera de la carpeta de la skin.
 */
export abstract class BaseSkinCarpetaRepository {
  constructor(
    protected readonly carpetaRepo: string = leerConfigSkins().carpetaRepo,
    protected readonly carpetaLocal: string = leerConfigSkins().carpetaLocal,
  ) {}

  /** La ruta en disco de un archivo de una skin del gestor; si se sale de su carpeta o la skin es del repositorio, error. */
  protected async dentroDeLocal(id: string, ruta: string): Promise<string> {
    if (!ID.test(id)) throw new Error('Esa skin no existe.');
    if (await this.esCarpeta(path.join(this.carpetaRepo, id))) throw new SkinDelRepoError('Esa skin viene con el código: no se puede cambiar.');
    const raiz = path.resolve(this.carpetaLocal, id);
    const destino = path.resolve(raiz, ruta);
    if (destino === raiz || !destino.startsWith(raiz + path.sep)) throw new Error('Ese archivo no es de la skin.');
    return destino;
  }

  protected async esCarpeta(ruta: string): Promise<boolean> {
    return (await fs.stat(ruta).catch(() => null))?.isDirectory() ?? false;
  }
}
