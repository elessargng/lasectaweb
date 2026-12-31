import { leerConfigSkins } from '../../config/skins';
import type { CatalogoSkinsDto } from '../../dto/skins/CatalogoSkinsDto';
import type { DefinicionSkinDto } from '../../dto/skins/DefinicionSkinDto';
import type { RecursoSkinDto } from '../../dto/skins/RecursoSkinDto';
import type { SkinDto } from '../../dto/skins/SkinDto';
import type { SkinGestionDto } from '../../dto/skins/SkinGestionDto';
import type { IArchivoSkinRepository } from '../../interfaces/repositories/skins/IArchivoSkinRepository';
import type { ISkinRepository } from '../../interfaces/repositories/skins/ISkinRepository';
import * as gestion from '../../models/skins/gestion';
import { SkinError, type CambiosSkin, type Leida, type Leidas } from '../../models/skins/gestion';
import { datosDeSkin, SKIN_DE_SERIE } from '../../models/skins/skins';
import { ArchivoSkinCarpetaRepository } from '../../repositories/disco/skins/ArchivoSkinCarpetaRepository';
import { SkinCarpetaRepository } from '../../repositories/disco/skins/SkinCarpetaRepository';
import { piezasSkins, type PiezasSkins } from './piezasSkins';

export { SkinError };

/**
 * Las skins de la sala de juego: las del repositorio (la de serie y las que vienen con el código, que solo se
 * clonan o se versionan) y las del gestor. Cada una hereda de otra (al final, de la de
 * serie) y cambia solo lo suyo. Da el catálogo de las publicadas y, para la administración,
 * crearlas, versionarlas, clonarlas, cambiarlas, borrarlas y subir sus archivos. Las reglas, en models/skins/gestion.
 */
export class SkinService {
  private readonly piezas: PiezasSkins;

  constructor(
    repositorio: ISkinRepository = new SkinCarpetaRepository(),
    archivos: IArchivoSkinRepository = new ArchivoSkinCarpetaRepository(),
    hoy: () => Date = () => new Date(),
    rutaPublica: string = leerConfigSkins().rutaPublica,
  ) {
    this.piezas = piezasSkins({ repositorio, archivos, hoy, rutaPublica });
  }

  /** Las publicadas (para elegir) y la de temporada que toca hoy, entera. */
  catalogo(): Promise<CatalogoSkinsDto> {
    return this.piezas.publicadas.catalogo();
  }

  /** Una publicada, como la ve la sala (null si no existe, no está publicada o no vale). */
  publicada(id: string): Promise<SkinDto | null> {
    return this.piezas.publicadas.publicada(id);
  }

  /** Todas, para el gestor (también las que no están publicadas o no valen). */
  async todas(): Promise<SkinGestionDto[]> {
    const todas = await this.piezas.lectura.leidas();
    return [...todas.keys()].map((id) => this.piezas.lectura.paraElGestor(id, todas)).sort(gestion.ordenDelGestor);
  }

  /** Una para el gestor (null si no existe). */
  async una(id: string): Promise<SkinGestionDto | null> {
    const todas = await this.piezas.lectura.leidas();
    return todas.has(id) ? this.piezas.lectura.paraElGestor(id, todas) : null;
  }

  /** Una nueva, sin publicar, que hereda de `hereda` (por defecto, de la de serie) y cambia lo que diga `definicion`. */
  async crear(nombre: unknown, definicion: unknown = {}, hereda: unknown = SKIN_DE_SERIE): Promise<SkinGestionDto> {
    const id = await this.piezas.altas.vacia(nombre, hereda);
    const cambiaAlgo = !!definicion && Object.keys(definicion).length > 0;
    return (await (cambiaAlgo ? this.cambiar(id, { definicion }) : this.una(id)))!;
  }

  /** Una nueva que hereda de esa y no cambia nada (todavía): sigue lo que cambie la otra. */
  versionar(id: string, nombre: unknown): Promise<SkinGestionDto> {
    return this.crear(nombre, {}, id);
  }

  /** Una copia entera de esa (sus archivos y lo que guarda), sin publicar: ya no sigue lo que cambie la otra. null si no existe. */
  async clonar(id: string, nombre: unknown): Promise<SkinGestionDto | null> {
    const nueva = await this.piezas.altas.copia(id, nombre);
    return nueva ? this.una(nueva) : null;
  }

  /**
   * Cambia lo que venga (nombre, de quién hereda, lo suyo, si está publicada) de una del
   * gestor: la skin, o null si no existe. Lo suyo llega con las rutas públicas de sus
   * archivos (ver ArchivosDeSkin.guardar).
   */
  async cambiar(id: string, cambios: CambiosSkin): Promise<SkinGestionDto | null> {
    const todas = await this.piezas.lectura.leidas();
    const actual = todas.get(id);
    if (!actual) return null;
    gestion.editable(actual.carpeta);
    const cabecera = gestion.cabeceraCambiada(id, cambios, todas);
    await this.piezas.skins.guardar(id, datosDeSkin(cabecera, await this.loSuyo(actual, cambios.definicion, todas)));
    return this.una(id);
  }

  /** Lo suyo de esa skin: lo que llega, ya guardado con sus archivos; o, si no llega nada, lo que tenía (si vale). */
  private async loSuyo(actual: Leida, definicion: unknown, todas: Leidas): Promise<DefinicionSkinDto> {
    if (definicion !== undefined) return this.piezas.archivos.guardar(actual.carpeta, definicion, gestion.paletaDeSerie(todas));
    if ('error' in actual.leida) throw new SkinError(`Primero hay que arreglarla: ${actual.leida.error}`);
    return actual.leida.propia;
  }

  /** false si no existía. No se borra una del repositorio ni una de la que heredan otras. */
  async borrar(id: string): Promise<boolean> {
    const todas = await this.piezas.lectura.leidas();
    const skin = todas.get(id);
    if (!skin) return false;
    gestion.editable(skin.carpeta);
    gestion.sinHijas(id, todas);
    return this.piezas.skins.borrar(id);
  }

  /** Sube un archivo para una skin del gestor (ver ArchivosDeSkin.subir); null si la skin no existe. */
  subirArchivo(id: string, datos: Buffer | undefined): Promise<RecursoSkinDto | null> {
    return this.piezas.archivos.subir(id, datos);
  }
}
