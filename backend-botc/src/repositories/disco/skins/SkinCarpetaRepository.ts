import fs from 'fs/promises';
import path from 'path';
import { leerConfigSkins } from '../../../config/skins';
import type { CarpetaSkinDto } from '../../../dto/skins/CarpetaSkinDto';
import type { ISkinRepository } from '../../../interfaces/repositories/skins/ISkinRepository';

const YML = 'skin.yml';
/** El nombre de la carpeta de una skin (lo demás que haya en las carpetas de skins se ignora). */
const ID = /^[a-z0-9][a-z0-9-]{0,59}$/;

/** Una skin del repositorio: no se puede cambiar. */
export class SkinDelRepoError extends Error {}

/**
 * Las skins en carpetas: las del repositorio (solo se leen) y las del gestor (se leen
 * y se escriben). Si un id está en los dos sitios, manda el del repositorio. Nunca
 * escribe fuera de la carpeta de la skin.
 */
export class SkinCarpetaRepository implements ISkinRepository {
  constructor(
    private carpetaRepo: string = leerConfigSkins().carpetaRepo,
    private carpetaLocal: string = leerConfigSkins().carpetaLocal,
  ) {}

  async listar(): Promise<CarpetaSkinDto[]> {
    const ids = new Map<string, 'repo' | 'local'>();
    for (const [carpeta, origen] of [[this.carpetaLocal, 'local'], [this.carpetaRepo, 'repo']] as const) {
      for (const id of await this.subcarpetas(carpeta)) ids.set(id, origen);
    }
    const leidas = await Promise.all([...ids.keys()].map((id) => this.leer(id)));
    return leidas.filter((c): c is CarpetaSkinDto => c !== null).sort((a, b) => a.id.localeCompare(b.id));
  }

  async leer(id: string): Promise<CarpetaSkinDto | null> {
    if (!ID.test(id)) return null;
    for (const [carpeta, origen] of [[this.carpetaRepo, 'repo'], [this.carpetaLocal, 'local']] as const) {
      const raiz = path.join(carpeta, id);
      if (!(await this.esCarpeta(raiz))) continue;
      const archivos: Record<string, number> = {};
      let ultima = 0;
      for (const [ruta, ms] of await this.recorrer(raiz, '')) {
        ultima = Math.max(ultima, ms);
        if (ruta !== YML) archivos[ruta] = ms;
      }
      const yml = await fs.readFile(path.join(raiz, YML), 'utf8').catch(() => null);
      return { id, origen, yml, archivos, actualizadaEn: new Date(ultima || 0).toISOString() };
    }
    return null;
  }

  async guardarYml(id: string, texto: string): Promise<void> {
    const destino = await this.dentroDeLocal(id, YML);
    await fs.mkdir(path.dirname(destino), { recursive: true });
    // Primero a un temporal y luego se cambia de nombre: nunca queda a medias
    const temporal = `${destino}.${process.pid}.tmp`;
    await fs.writeFile(temporal, texto, 'utf8');
    await fs.rename(temporal, destino);
  }

  async guardarArchivo(id: string, ruta: string, datos: Buffer): Promise<void> {
    const destino = await this.dentroDeLocal(id, ruta);
    await fs.mkdir(path.dirname(destino), { recursive: true });
    await fs.writeFile(destino, datos);
  }

  async moverArchivo(id: string, de: string, a: string): Promise<void> {
    const origen = await this.dentroDeLocal(id, de);
    const destino = await this.dentroDeLocal(id, a);
    await fs.mkdir(path.dirname(destino), { recursive: true });
    await fs.rename(origen, destino);
  }

  async borrarArchivo(id: string, ruta: string): Promise<void> {
    const destino = await this.dentroDeLocal(id, ruta);
    await fs.rm(destino, { recursive: true, force: true });
    // Sin carpetas vacías por medio
    for (let carpeta = path.dirname(destino); carpeta !== path.join(this.carpetaLocal, id); carpeta = path.dirname(carpeta)) {
      if ((await fs.readdir(carpeta).catch(() => ['?'])).length) break;
      await fs.rmdir(carpeta).catch(() => {});
    }
  }

  async copiar(origen: string, destino: string): Promise<void> {
    const de = await this.leer(origen);
    if (!de) throw new Error(`No existe la skin ${origen}.`);
    if (!ID.test(destino) || (await this.leer(destino))) throw new Error(`Ya existe la skin ${destino}.`);
    const raiz = path.join(de.origen === 'repo' ? this.carpetaRepo : this.carpetaLocal, origen);
    await fs.mkdir(path.join(this.carpetaLocal, destino), { recursive: true });
    await fs.cp(raiz, path.join(this.carpetaLocal, destino), { recursive: true, filter: (f) => !path.basename(f).startsWith('.') || f === raiz });
  }

  async borrar(id: string): Promise<boolean> {
    if (!ID.test(id) || (await this.esCarpeta(path.join(this.carpetaRepo, id)))) return false;
    const raiz = path.join(this.carpetaLocal, id);
    if (!(await this.esCarpeta(raiz))) return false;
    await fs.rm(raiz, { recursive: true, force: true });
    return true;
  }

  /** La ruta en disco de un archivo de una skin del gestor; si se sale de su carpeta o la skin es del repositorio, error. */
  private async dentroDeLocal(id: string, ruta: string): Promise<string> {
    if (!ID.test(id)) throw new Error('Esa skin no existe.');
    if (await this.esCarpeta(path.join(this.carpetaRepo, id))) throw new SkinDelRepoError('Esa skin viene con el código: no se puede cambiar.');
    const raiz = path.resolve(this.carpetaLocal, id);
    const destino = path.resolve(raiz, ruta);
    if (destino === raiz || !destino.startsWith(raiz + path.sep)) throw new Error('Ese archivo no es de la skin.');
    return destino;
  }

  private async subcarpetas(carpeta: string): Promise<string[]> {
    const entradas = await fs.readdir(carpeta, { withFileTypes: true }).catch(() => []);
    return entradas.filter((e) => e.isDirectory() && ID.test(e.name)).map((e) => e.name);
  }

  private async esCarpeta(ruta: string): Promise<boolean> {
    return (await fs.stat(ruta).catch(() => null))?.isDirectory() ?? false;
  }

  /** Cada archivo de la carpeta (también en subcarpetas, y en .pendiente) con su fecha. */
  private async recorrer(raiz: string, prefijo: string): Promise<[string, number][]> {
    const entradas = await fs.readdir(path.join(raiz, prefijo), { withFileTypes: true }).catch(() => []);
    const lista: [string, number][] = [];
    for (const e of entradas) {
      const ruta = prefijo ? `${prefijo}/${e.name}` : e.name;
      if (e.isDirectory()) lista.push(...(await this.recorrer(raiz, ruta)));
      else if (e.isFile() && !e.name.endsWith('.tmp')) lista.push([ruta, (await fs.stat(path.join(raiz, ruta))).mtimeMs]);
    }
    return lista;
  }
}
