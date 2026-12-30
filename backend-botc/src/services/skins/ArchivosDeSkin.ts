import { comprobarArchivo, TIPO_DE_FORMATO } from '@lasecta/backend-comun/models/archivos';
import type { DefinicionSkinDto } from '../../dto/skins/DefinicionSkinDto';
import type { RecursoSkinDto } from '../../dto/skins/RecursoSkinDto';
import type { SkinGuardadaDto } from '../../dto/skins/SkinGuardadaDto';
import { colocarArchivos } from '../../models/skins/archivosSubidos';
import { editable, SkinError } from '../../models/skins/gestion';
import type { SkinModel } from '../../models/skins/SkinModel';
import { prepararDefinicion, REGLA_RECURSO_SKIN } from '../../models/skins/skins';
import type { SkinsLeidas } from './SkinsLeidas';

/** Lo que llega no es un archivo de esa skin. */
const noEsSuyo = (que: string, formatos: readonly string[]): never => {
  throw new SkinError(`${que}: tiene que ser un archivo de esta skin (${formatos.join(', ')}).`);
};

/**
 * Los archivos de las skins del gestor (clase común de SkinService): se suben
 * aparte y, al guardar la skin, cada uno toma el nombre de su pieza y los que ya no usa se borran.
 */
export class ArchivosDeSkin {
  constructor(
    private readonly skins: SkinModel,
    private readonly lectura: SkinsLeidas,
  ) {}

  /**
   * Guarda un archivo para una skin del gestor, si es de un formato que se admite y no es
   * demasiado grande. Espera aparte hasta que se guarde la skin: su ruta pública y qué es. null si la skin no existe.
   */
  async subir(id: string, datos: Buffer | undefined): Promise<RecursoSkinDto | null> {
    const skin = await this.skins.buscar(id);
    if (!skin) return null;
    editable(skin);
    if (!datos?.length) throw new SkinError('Falta el archivo.');
    const comprobado = comprobarArchivo(datos, REGLA_RECURSO_SKIN);
    if ('error' in comprobado) throw new SkinError(comprobado.error);
    const ruta = await this.skins.subir(id, datos, comprobado.formato);
    return { url: this.lectura.ruta(id, ruta, Date.now()), tipo: TIPO_DE_FORMATO[comprobado.formato] };
  }

  /**
   * Lo suyo que llega del gestor (con rutas públicas), ya guardado: los subidos, con el
   * nombre de su pieza; los archivos que ya no usa, fuera. Lo devuelve con los archivos relativos.
   */
  async guardar(carpeta: SkinGuardadaDto, valor: unknown, paletaBase: Record<string, string>): Promise<DefinicionSkinDto> {
    const { propia, movidos, sobran } = colocarArchivos(this.relativa(carpeta, valor, paletaBase), carpeta);
    for (const [de, a] of movidos) await this.skins.moverArchivo(carpeta.id, de, a);
    for (const a of sobran) await this.skins.borrarArchivo(carpeta.id, a);
    return propia;
  }

  /** Lo suyo, comprobado y con sus archivos relativos (cada ruta pública tiene que ser de un archivo de esa skin). */
  private relativa(carpeta: SkinGuardadaDto, valor: unknown, paletaBase: Record<string, string>): DefinicionSkinDto {
    const suyo = (v: unknown, formatos: readonly string[]) => this.archivoSuyo(carpeta, v, formatos);
    const conRutas = prepararDefinicion(valor, (v, que, formatos) => suyo(v, formatos) ?? noEsSuyo(que, formatos), paletaBase);
    if ('error' in conRutas) throw new SkinError(conRutas.error);
    return conRutas.definicion;
  }

  /** El archivo de la skin que hay detrás de una ruta pública suya, si es de uno de esos formatos; si no, null. */
  private archivoSuyo(carpeta: SkinGuardadaDto, valor: unknown, formatos: readonly string[]): string | null {
    const archivo = typeof valor === 'string' ? this.archivoDeRuta(carpeta.id, valor) : null;
    const ext = archivo?.slice(archivo.lastIndexOf('.') + 1) ?? '';
    return archivo && archivo in carpeta.archivos && formatos.includes(ext) ? archivo : null;
  }

  /** El archivo que hay detrás de una ruta pública de esa skin (con o sin el servidor delante), o null si no es suya. */
  private archivoDeRuta(id: string, ruta: string): string | null {
    const sinServidor = ruta.replace(/^https?:\/\/[^/]+/, '').split(/[?#]/)[0];
    const prefijo = `${this.lectura.rutaPublica}/${id}/`;
    return sinServidor.startsWith(prefijo) ? decodeURIComponent(sinServidor.slice(prefijo.length)) : null;
  }
}
