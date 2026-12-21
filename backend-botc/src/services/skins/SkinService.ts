import { comprobarArchivo, TIPO_DE_FORMATO } from '@lasecta/backend-comun/models/archivos';
import { leerConfigSkins } from '../../config/skins';
import {
  archivosDe,
  cadenaDe,
  datosDeSkin,
  esIdSkin,
  fusionar,
  idDeNombre,
  mapearArchivos,
  nombreDeSkin,
  prepararDefinicion,
  procedencias,
  REGLA_RECURSO_SKIN,
  SKIN_DE_SERIE,
  skinDeTemporada,
  validarSkin,
  type CabeceraSkin,
  type SkinLeida,
} from '../../models/skins/skins';
import { SkinModel } from '../../models/skins/SkinModel';
import { SkinCarpetaRepository } from '../../repositories/disco/skins/SkinCarpetaRepository';
import type { ISkinRepository } from '../../interfaces/repositories/skins/ISkinRepository';
import { ArchivoSkinCarpetaRepository } from '../../repositories/disco/skins/ArchivoSkinCarpetaRepository';
import type { IArchivoSkinRepository } from '../../interfaces/repositories/skins/IArchivoSkinRepository';
import type { CatalogoSkinsDto } from '../../dto/skins/CatalogoSkinsDto';
import type { DefinicionSkinDto } from '../../dto/skins/DefinicionSkinDto';
import type { RecursoSkinDto } from '../../dto/skins/RecursoSkinDto';
import type { SkinDto } from '../../dto/skins/SkinDto';
import type { SkinGestionDto } from '../../dto/skins/SkinGestionDto';
import type { SkinGuardadaDto } from '../../dto/skins/SkinGuardadaDto';

/** Lo que se pide no vale (el mensaje es para el usuario). */
export class SkinError extends Error {}

/** Una skin como está guardada y comprobada. */
interface Leida {
  carpeta: SkinGuardadaDto;
  leida: SkinLeida;
}

/**
 * Las skins de la sala de juego: las del repositorio (la de serie y las que vienen con el código, que solo se
 * clonan o se versionan) y las del gestor. Cada una hereda de otra (al final, de la de
 * serie) y cambia solo lo suyo. Da el catálogo de las publicadas (con la de temporada
 * que toca) y, para la administración, crearlas, versionarlas, clonarlas, cambiarlas,
 * borrarlas y subir sus archivos.
 */
export class SkinService {
  private readonly skins: SkinModel;

  constructor(
    repositorio: ISkinRepository = new SkinCarpetaRepository(),
    archivos: IArchivoSkinRepository = new ArchivoSkinCarpetaRepository(),
    private readonly hoy: () => Date = () => new Date(),
    private readonly rutaPublica: string = leerConfigSkins().rutaPublica,
  ) {
    this.skins = new SkinModel(repositorio, archivos);
  }

  /** Las publicadas (para elegir) y la de temporada que toca hoy, entera. */
  async catalogo(): Promise<CatalogoSkinsDto> {
    const todas = await this.leidas();
    const publicadas = [...todas.keys()]
      .map((id) => this.paraLaSala(id, todas))
      .filter((s): s is SkinDto => s !== null && s.publicada)
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    const serie = todas.get(SKIN_DE_SERIE);
    return {
      skins: publicadas.map((s) => ({ id: s.id, nombre: s.nombre, ...(s.definicion.descripcion ? { descripcion: s.definicion.descripcion } : {}) })),
      temporada: skinDeTemporada(publicadas, this.hoy()),
      deSerie: serie ? this.conRutas(serie) : {},
    };
  }

  /** Una publicada, como la ve la sala (null si no existe, no está publicada o no vale). */
  async publicada(id: string): Promise<SkinDto | null> {
    if (!esIdSkin(id)) return null;
    const skin = this.paraLaSala(id, await this.leidas());
    return skin?.publicada ? skin : null;
  }

  /** La de temporada que toca hoy (con ella se estrena cada sala), o null si no hay. */
  async deTemporada(): Promise<SkinDto | null> {
    return (await this.catalogo()).temporada;
  }

  /** Todas, para el gestor (también las que no están publicadas o no valen). */
  async todas(): Promise<SkinGestionDto[]> {
    const todas = await this.leidas();
    return [...todas.keys()]
      .map((id) => this.paraElGestor(id, todas))
      .sort((a, b) => Number(b.id === SKIN_DE_SERIE) - Number(a.id === SKIN_DE_SERIE) || a.nombre.localeCompare(b.nombre, 'es'));
  }

  /** Una para el gestor (null si no existe). */
  async una(id: string): Promise<SkinGestionDto | null> {
    const todas = await this.leidas();
    return todas.has(id) ? this.paraElGestor(id, todas) : null;
  }

  /** Una nueva, sin publicar, que hereda de `hereda` (por defecto, de la de serie) y cambia lo que diga `definicion`. */
  async crear(nombre: unknown, definicion: unknown = {}, hereda: unknown = SKIN_DE_SERIE): Promise<SkinGestionDto> {
    const todas = await this.leidas();
    const limpio = this.nombreLibre(nombre, todas);
    if (!esIdSkin(hereda) || !todas.has(hereda)) throw new SkinError('Esa skin no existe.');
    const id = this.idLibre(limpio, todas);
    await this.skins.guardar(id, datosDeSkin({ nombre: limpio, hereda, publicada: false }, {}));
    if (definicion && Object.keys(definicion as object).length) return (await this.cambiar(id, { definicion }))!;
    return (await this.una(id))!;
  }

  /** Una nueva que hereda de esa y no cambia nada (todavía): sigue lo que cambie la otra. */
  versionar(id: string, nombre: unknown): Promise<SkinGestionDto> {
    return this.crear(nombre, {}, id);
  }

  /** Una copia entera de esa (sus archivos y lo que guarda), sin publicar: ya no sigue lo que cambie la otra. */
  async clonar(id: string, nombre: unknown): Promise<SkinGestionDto | null> {
    const todas = await this.leidas();
    const origen = todas.get(id);
    if (!origen) return null;
    if ('error' in origen.leida) throw new SkinError(`No se puede clonar: ${origen.leida.error}`);
    const limpio = this.nombreLibre(nombre, todas);
    const nueva = this.idLibre(limpio, todas);
    await this.skins.copiar(id, nueva);
    await this.skins.guardar(nueva, datosDeSkin({ ...origen.leida.cabecera, nombre: limpio, publicada: false }, origen.leida.propia));
    return this.una(nueva);
  }

  /**
   * Cambia lo que venga (nombre, de quién hereda, lo suyo, si está publicada) de una del
   * gestor: la skin, o null si no existe. Lo suyo llega con las rutas públicas de sus
   * archivos; los recién subidos toman el nombre de su pieza y los que ya no usa se borran.
   */
  async cambiar(id: string, cambios: { nombre?: unknown; hereda?: unknown; definicion?: unknown; publicada?: unknown }): Promise<SkinGestionDto | null> {
    const todas = await this.leidas();
    const actual = todas.get(id);
    if (!actual) return null;
    this.editable(actual.carpeta);
    const antes = actual.leida.cabecera;
    const cabecera: CabeceraSkin = {
      nombre: cambios.nombre === undefined ? antes.nombre : this.nombreLibre(cambios.nombre, todas, id),
      hereda: cambios.hereda === undefined ? antes.hereda : this.madreValida(id, cambios.hereda, todas),
      publicada: antes.publicada,
    };
    if (cambios.publicada !== undefined) {
      if (typeof cambios.publicada !== 'boolean') throw new SkinError('Di si la skin está publicada o no.');
      cabecera.publicada = cambios.publicada;
    }
    let propia: DefinicionSkinDto;
    if (cambios.definicion !== undefined) {
      propia = await this.guardarArchivosDe(id, actual.carpeta, cambios.definicion, this.paletaDeSerie(todas));
    } else if ('error' in actual.leida) {
      throw new SkinError(`Primero hay que arreglarla: ${actual.leida.error}`);
    } else {
      propia = actual.leida.propia;
    }
    await this.skins.guardar(id, datosDeSkin(cabecera, propia));
    return this.una(id);
  }

  /** false si no existía. No se borra una del repositorio ni una de la que heredan otras. */
  async borrar(id: string): Promise<boolean> {
    const todas = await this.leidas();
    const skin = todas.get(id);
    if (!skin) return false;
    this.editable(skin.carpeta);
    const hijas = this.hijasDe(id, todas);
    if (hijas.length) throw new SkinError(`No se puede borrar: heredan de ella ${hijas.map((h) => todas.get(h)!.leida.cabecera.nombre).join(', ')}.`);
    return this.skins.borrar(id);
  }

  /**
   * Guarda un archivo para una skin del gestor, si es de un formato que se admite y no es
   * demasiado grande. Espera aparte hasta que se guarde la skin (entonces toma el nombre
   * de su pieza): su ruta pública y qué es.
   */
  async subirArchivo(id: string, datos: Buffer | undefined): Promise<RecursoSkinDto | null> {
    const skin = await this.skins.buscar(id);
    if (!skin) return null;
    this.editable(skin);
    if (!datos?.length) throw new SkinError('Falta el archivo.');
    const comprobado = comprobarArchivo(datos, REGLA_RECURSO_SKIN);
    if ('error' in comprobado) throw new SkinError(comprobado.error);
    const ruta = await this.skins.subir(id, datos, comprobado.formato);
    return { url: this.ruta(id, ruta, Date.now()), tipo: TIPO_DE_FORMATO[comprobado.formato] };
  }

  // --- Lo de dentro ---

  /** Todas, comprobadas (el contraste de cada una, sobre la paleta de la de serie). */
  private async leidas(): Promise<Map<string, Leida>> {
    const carpetas = await this.skins.todas();
    const serie = carpetas.find((c) => c.id === SKIN_DE_SERIE);
    const leidaSerie = serie ? validarSkin(serie) : null;
    const base = leidaSerie && 'propia' in leidaSerie ? (leidaSerie.propia.paleta ?? {}) : {};
    return new Map(carpetas.map((c) => [c.id, { carpeta: c, leida: c === serie && leidaSerie ? leidaSerie : validarSkin(c, base) }]));
  }

  /** La paleta de la de serie (sobre ella se mide el contraste de las demás). */
  private paletaDeSerie(todas: Map<string, Leida>): Record<string, string> {
    const serie = todas.get(SKIN_DE_SERIE)?.leida;
    return serie && 'propia' in serie ? (serie.propia.paleta ?? {}) : {};
  }

  /** La ruta pública de un archivo (con su fecha: si cambia, se vuelve a pedir). */
  private ruta(id: string, archivo: string, ms: number): string {
    return `${this.rutaPublica}/${id}/${archivo}?v=${Math.round(ms).toString(36)}`;
  }

  /** Lo suyo, con las rutas públicas de sus archivos. */
  private conRutas(l: Leida): DefinicionSkinDto {
    if ('error' in l.leida) return {};
    return mapearArchivos(l.leida.propia, (v) => this.ruta(l.carpeta.id, v, l.carpeta.archivos[v] ?? 0));
  }

  /** De la de serie hasta ella (sus ids), o por qué no vale. */
  private cadena(id: string, todas: Map<string, Leida>): string[] | { error: string } {
    return cadenaDe(id, (x) => (todas.has(x) ? todas.get(x)!.leida.cabecera.hereda : undefined));
  }

  /** Las capas que se funden para esa cadena (y la primera skin que no vale, si alguna). */
  private capas(cadena: string[], todas: Map<string, Leida>): { id: string; definicion: DefinicionSkinDto }[] | { error: string } {
    const mala = cadena.map((x) => todas.get(x)!).find((l) => 'error' in l.leida);
    if (mala && 'error' in mala.leida) return { error: mala.carpeta.id === cadena[cadena.length - 1] ? mala.leida.error : `Hereda de «${mala.leida.cabecera.nombre}», que no vale: ${mala.leida.error}` };
    return cadena.map((x) => ({ id: x, definicion: this.conRutas(todas.get(x)!) }));
  }

  /** Como la ve la sala: lo suyo encima de lo heredado, sin lo de serie (la sala ya lo tiene). null si no vale o es la de serie. */
  private paraLaSala(id: string, todas: Map<string, Leida>): SkinDto | null {
    if (id === SKIN_DE_SERIE) return null;
    const cadena = this.cadena(id, todas);
    if ('error' in cadena) return null;
    const capas = this.capas(cadena.filter((x) => x !== SKIN_DE_SERIE), todas);
    if ('error' in capas) return null;
    const l = todas.get(id)!;
    return {
      id,
      nombre: l.leida.cabecera.nombre,
      publicada: l.leida.cabecera.publicada,
      actualizadaEn: l.carpeta.actualizadaEn,
      definicion: capas.reduce<DefinicionSkinDto>((d, c) => fusionar(d, c.definicion), {}),
    };
  }

  private paraElGestor(id: string, todas: Map<string, Leida>): SkinGestionDto {
    const l = todas.get(id)!;
    const cabecera = l.leida.cabecera;
    let error = 'error' in l.leida ? l.leida.error : undefined;
    let heredada: DefinicionSkinDto = {};
    let procedencia: Record<string, string> = {};
    if (cabecera.hereda !== null) {
      const cadena = this.cadena(cabecera.hereda, todas);
      const capas = 'error' in cadena ? cadena : this.capas(cadena, todas);
      if ('error' in capas) error ??= capas.error;
      else {
        heredada = capas.reduce<DefinicionSkinDto>((d, c) => fusionar(d, c.definicion), {});
        procedencia = procedencias(capas);
      }
      // Que no herede de sí misma dando la vuelta
      const propia = this.cadena(id, todas);
      if ('error' in propia) error ??= propia.error;
    }
    return {
      id,
      nombre: cabecera.nombre,
      publicada: cabecera.publicada,
      actualizadaEn: l.carpeta.actualizadaEn,
      origen: l.carpeta.origen,
      editable: l.carpeta.origen === 'local',
      hereda: cabecera.hereda,
      hijas: this.hijasDe(id, todas),
      propia: this.conRutas(l),
      heredada,
      procedencia,
      ...(error ? { error } : {}),
    };
  }

  private hijasDe(id: string, todas: Map<string, Leida>): string[] {
    return [...todas.values()].filter((l) => l.leida.cabecera.hereda === id).map((l) => l.carpeta.id).sort();
  }

  private editable(carpeta: SkinGuardadaDto): void {
    if (carpeta.origen !== 'local') throw new SkinError('Esta skin viene con el código: no se puede cambiar, pero sí clonarla o versionarla.');
  }

  private nombreLibre(nombre: unknown, todas: Map<string, Leida>, salvo?: string): string {
    const limpio = nombreDeSkin(nombre);
    if ('error' in limpio) throw new SkinError(limpio.error);
    const igual = (l: Leida) => l.carpeta.id !== salvo && l.leida.cabecera.nombre.toLowerCase() === limpio.nombre.toLowerCase();
    if ([...todas.values()].some(igual)) throw new SkinError('Ya hay una skin con ese nombre.');
    return limpio.nombre;
  }

  /** El id (la carpeta) de una nueva: el de su nombre o, si ya está, con un número. */
  private idLibre(nombre: string, todas: Map<string, Leida>): string {
    const base = idDeNombre(nombre).slice(0, 56);
    let id = base;
    for (let n = 2; todas.has(id); n++) id = `${base}-${n}`;
    return id;
  }

  /** De quién puede heredar: una que exista y sin dar la vuelta (ni ella misma ni una de sus hijas). */
  private madreValida(id: string, hereda: unknown, todas: Map<string, Leida>): string {
    const madre = hereda === null ? SKIN_DE_SERIE : hereda;
    if (!esIdSkin(madre) || !todas.has(madre)) throw new SkinError('Esa skin no existe.');
    const cadena = cadenaDe(id, (x) => (x === id ? madre : todas.has(x) ? todas.get(x)!.leida.cabecera.hereda : undefined));
    if ('error' in cadena) throw new SkinError(cadena.error);
    return madre;
  }

  /** El archivo de la skin que hay detrás de una ruta pública suya (con o sin el servidor delante), o null si no es suya. */
  private archivoDeRuta(id: string, ruta: string): string | null {
    const sinServidor = ruta.replace(/^https?:\/\/[^/]+/, '').split(/[?#]/)[0];
    const prefijo = `${this.rutaPublica}/${id}/`;
    return sinServidor.startsWith(prefijo) ? decodeURIComponent(sinServidor.slice(prefijo.length)) : null;
  }

  /**
   * Lo suyo que llega del gestor (con rutas públicas), ya guardado: los subidos, con el
   * nombre de su pieza; los archivos que ya no usa, fuera. Lo devuelve con los archivos relativos.
   */
  private async guardarArchivosDe(id: string, carpeta: SkinGuardadaDto, valor: unknown, paletaBase: Record<string, string>): Promise<DefinicionSkinDto> {
    const conRutas = prepararDefinicion(valor, (v, que, formatos) => {
      const archivo = typeof v === 'string' ? this.archivoDeRuta(id, v) : null;
      const ext = archivo?.slice(archivo.lastIndexOf('.') + 1) ?? '';
      if (!archivo || !(archivo in carpeta.archivos) || !(formatos as string[]).includes(ext)) {
        throw new SkinError(`${que}: tiene que ser un archivo de esta skin (${formatos.join(', ')}).`);
      }
      return archivo;
    }, paletaBase);
    if ('error' in conRutas) throw new SkinError(conRutas.error);

    // Cada subido, al nombre de su pieza (si otra pieza ya usa ese nombre, con un número detrás)
    const subidos = new Set(carpeta.subidos);
    const usados = new Set(archivosDe(conRutas.definicion).filter((a) => !subidos.has(a)));
    const movidos: [string, string][] = [];
    const propia = mapearArchivos(conRutas.definicion, (v, p) => {
      if (!subidos.has(v)) return v;
      const ext = v.slice(v.lastIndexOf('.') + 1);
      let destino = `${p.nombre}.${ext}`;
      for (let n = 2; usados.has(destino); n++) destino = `${p.nombre}-${n}.${ext}`;
      usados.add(destino);
      movidos.push([v, destino]);
      return destino;
    });
    for (const [de, a] of movidos) await this.skins.moverArchivo(id, de, a);

    // Fuera los que ya no usa (también los subidos que no se quedaron)
    const movidosDe = new Set(movidos.map(([de]) => de));
    for (const a of Object.keys(carpeta.archivos)) {
      if (!usados.has(a) && !movidosDe.has(a)) await this.skins.borrarArchivo(id, a);
    }
    return propia;
  }
}
