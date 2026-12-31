import fs from 'fs/promises';
import path from 'path';
import YAML from 'yaml';
import type { DatosSkinDto } from '../../../dto/skins/DatosSkinDto';
import type { SkinGuardadaDto } from '../../../dto/skins/SkinGuardadaDto';
import type { ISkinRepository } from '../../../interfaces/repositories/skins/ISkinRepository';
import { BaseSkinCarpetaRepository, ID, SUBIDOS, YML } from './BaseSkinCarpetaRepository';

/** En el skin.yml, estas van primero; lo demás, en el orden en que venga. */
const PRIMERO = ['nombre', 'descripcion', 'hereda', 'publicada', 'temporada'];
const orden = (k: string) => (PRIMERO.includes(k) ? PRIMERO.indexOf(k) : PRIMERO.length);

const CABECERA_YML =
  '# Lo que guarda la skin. Las rutas de sus archivos son relativas a esta carpeta.\n' +
  '# Lo que no dice, lo hereda (de «hereda» o, sin él, de la de serie: skins/default).\n' +
  '# Lo escribe también el gestor de skins.\n';

/**
 * Las skins en carpetas: cada una, un skin.yml con lo que guarda y sus archivos. Si un
 * id está en los dos sitios, manda el del repositorio. Sus archivos sueltos, en
 * ArchivoSkinCarpetaRepository.
 */
export class SkinCarpetaRepository extends BaseSkinCarpetaRepository implements ISkinRepository {
  async listar(): Promise<SkinGuardadaDto[]> {
    const ids = new Set([...(await this.subcarpetas(this.carpetaLocal)), ...(await this.subcarpetas(this.carpetaRepo))]);
    const leidas = await Promise.all([...ids].map((id) => this.leer(id)));
    return leidas.filter((c): c is SkinGuardadaDto => c !== null).sort((a, b) => a.id.localeCompare(b.id));
  }

  async leer(id: string): Promise<SkinGuardadaDto | null> {
    if (!ID.test(id)) return null;
    for (const [carpeta, origen] of [[this.carpetaRepo, 'repo'], [this.carpetaLocal, 'local']] as const) {
      const raiz = path.join(carpeta, id);
      if (await this.esCarpeta(raiz)) return { id, origen, ...(await this.contenido(raiz)) };
    }
    return null;
  }

  /** Primero a un temporal y luego se cambia de nombre: nunca queda a medias. */
  async guardar(id: string, datos: DatosSkinDto): Promise<void> {
    const destino = await this.dentroDeLocal(id, YML);
    await fs.mkdir(path.dirname(destino), { recursive: true });
    const ordenados = Object.fromEntries(Object.entries(datos).filter(([, v]) => v !== undefined).sort(([a], [b]) => orden(a) - orden(b)));
    const temporal = `${destino}.${process.pid}.tmp`;
    await fs.writeFile(temporal, CABECERA_YML + YAML.stringify(ordenados, { lineWidth: 0 }), 'utf8');
    await fs.rename(temporal, destino);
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

  /** Lo que hay en la carpeta de una skin: lo que guarda, sus archivos (y cuáles esperan aparte) y cuándo cambió. */
  private async contenido(raiz: string): Promise<Omit<SkinGuardadaDto, 'id' | 'origen'>> {
    const todos = await this.recorrer(raiz, '');
    const archivos = Object.fromEntries(todos.filter(([ruta]) => ruta !== YML));
    const ultima = Math.max(0, ...todos.map(([, ms]) => ms));
    const texto = await fs.readFile(path.join(raiz, YML), 'utf8').catch(() => null);
    const subidos = Object.keys(archivos).filter((a) => a.startsWith(`${SUBIDOS}/`));
    return { ...this.datosDe(texto), archivos, subidos, actualizadaEn: new Date(ultima).toISOString() };
  }

  /** Lo que guarda, del texto de su skin.yml (sin él, nada), o por qué no se puede leer. */
  private datosDe(texto: string | null): { datos: DatosSkinDto; error?: string } {
    let yml: unknown;
    try {
      yml = texto === null ? {} : (YAML.parse(texto) ?? {});
    } catch (e) {
      return { datos: {}, error: `Su ${YML} no se puede leer: ${(e as Error).message.split('\n')[0]}` };
    }
    return typeof yml !== 'object' || Array.isArray(yml) ? { datos: {}, error: `Su ${YML} no vale.` } : { datos: yml as DatosSkinDto };
  }

  private async subcarpetas(carpeta: string): Promise<string[]> {
    const entradas = await fs.readdir(carpeta, { withFileTypes: true }).catch(() => []);
    return entradas.filter((e) => e.isDirectory() && ID.test(e.name)).map((e) => e.name);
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
