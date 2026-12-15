import { randomUUID } from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import YAML from 'yaml';
import { leerConfigSkins } from '../../../config/skins';
import type { DatosSkinDto } from '../../../dto/skins/DatosSkinDto';
import type { SkinGuardadaDto } from '../../../dto/skins/SkinGuardadaDto';
import type { ISkinRepository } from '../../../interfaces/repositories/skins/ISkinRepository';

/** Lo que guarda cada skin, en su carpeta. */
const YML = 'skin.yml';
/** Donde esperan los archivos subidos hasta que se guarda la skin. */
const SUBIDOS = '.pendiente';
/** El nombre de la carpeta de una skin (lo demás que haya en las carpetas de skins se ignora). */
const ID = /^[a-z0-9][a-z0-9-]{0,59}$/;
/** En el skin.yml, estas van primero; lo demás, en el orden en que venga. */
const PRIMERO = ['nombre', 'descripcion', 'hereda', 'publicada', 'temporada'];

const CABECERA_YML =
  '# Lo que guarda la skin. Las rutas de sus archivos son relativas a esta carpeta.\n' +
  '# Lo que no dice, lo hereda (de «hereda» o, sin él, de la de serie: skins/default).\n' +
  '# Lo escribe también el gestor de skins.\n';

/** Una skin del repositorio: no se puede cambiar. */
export class SkinDelRepoError extends Error {}

/**
 * Las skins en carpetas: las del repositorio (solo se leen) y las del gestor (se leen
 * y se escriben). Cada una, un skin.yml con lo que guarda y sus archivos. Si un id está
 * en los dos sitios, manda el del repositorio. Nunca escribe fuera de la carpeta de la skin.
 */
export class SkinCarpetaRepository implements ISkinRepository {
  constructor(
    private carpetaRepo: string = leerConfigSkins().carpetaRepo,
    private carpetaLocal: string = leerConfigSkins().carpetaLocal,
  ) {}

  async listar(): Promise<SkinGuardadaDto[]> {
    const ids = new Set<string>();
    for (const carpeta of [this.carpetaLocal, this.carpetaRepo]) {
      for (const id of await this.subcarpetas(carpeta)) ids.add(id);
    }
    const leidas = await Promise.all([...ids].map((id) => this.leer(id)));
    return leidas.filter((c): c is SkinGuardadaDto => c !== null).sort((a, b) => a.id.localeCompare(b.id));
  }

  async leer(id: string): Promise<SkinGuardadaDto | null> {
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
      const texto = await fs.readFile(path.join(raiz, YML), 'utf8').catch(() => null);
      return {
        id,
        origen,
        ...this.datosDe(texto),
        archivos,
        subidos: Object.keys(archivos).filter((a) => a.startsWith(`${SUBIDOS}/`)),
        actualizadaEn: new Date(ultima || 0).toISOString(),
      };
    }
    return null;
  }

  async guardar(id: string, datos: DatosSkinDto): Promise<void> {
    const destino = await this.dentroDeLocal(id, YML);
    await fs.mkdir(path.dirname(destino), { recursive: true });
    const entradas = Object.entries(datos).filter(([, v]) => v !== undefined);
    const orden = (k: string) => (PRIMERO.includes(k) ? PRIMERO.indexOf(k) : PRIMERO.length);
    const ordenados = Object.fromEntries(entradas.sort(([a], [b]) => orden(a) - orden(b)));
    // Primero a un temporal y luego se cambia de nombre: nunca queda a medias
    const temporal = `${destino}.${process.pid}.tmp`;
    await fs.writeFile(temporal, CABECERA_YML + YAML.stringify(ordenados, { lineWidth: 0 }), 'utf8');
    await fs.rename(temporal, destino);
  }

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

  async borrarArchivo(id: string, ruta: string): Promise<void> {
    const destino = await this.dentroDeLocal(id, ruta);
    if (path.basename(destino) === YML && path.dirname(destino) === path.resolve(this.carpetaLocal, id)) throw new Error('Ese archivo no es de la skin.');
    await fs.rm(destino, { force: true });
    await this.sinCarpetasVacias(id, destino);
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

  /** Lo que guarda, del texto de su skin.yml (sin él, nada), o por qué no se puede leer. */
  private datosDe(texto: string | null): { datos: DatosSkinDto; error?: string } {
    if (texto === null) return { datos: {} };
    let yml: unknown;
    try {
      yml = YAML.parse(texto) ?? {};
    } catch (e) {
      return { datos: {}, error: `Su ${YML} no se puede leer: ${(e as Error).message.split('\n')[0]}` };
    }
    if (typeof yml !== 'object' || Array.isArray(yml)) return { datos: {}, error: `Su ${YML} no vale.` };
    return { datos: yml as DatosSkinDto };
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

  /** Quita las carpetas que se han quedado vacías entre ese archivo y la carpeta de la skin. */
  private async sinCarpetasVacias(id: string, archivo: string): Promise<void> {
    const raiz = path.resolve(this.carpetaLocal, id);
    for (let carpeta = path.dirname(archivo); carpeta !== raiz && carpeta.startsWith(raiz); carpeta = path.dirname(carpeta)) {
      if ((await fs.readdir(carpeta).catch(() => ['?'])).length) break;
      await fs.rmdir(carpeta).catch(() => {});
    }
  }

  private async subcarpetas(carpeta: string): Promise<string[]> {
    const entradas = await fs.readdir(carpeta, { withFileTypes: true }).catch(() => []);
    return entradas.filter((e) => e.isDirectory() && ID.test(e.name)).map((e) => e.name);
  }

  private async esCarpeta(ruta: string): Promise<boolean> {
    return (await fs.stat(ruta).catch(() => null))?.isDirectory() ?? false;
  }

  /** Cada archivo de la carpeta (también en subcarpetas, y los subidos) con su fecha. */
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
