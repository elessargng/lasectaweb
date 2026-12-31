import type { IdiomaDto } from '../../dto/catalogo/IdiomaDto';
import type { TraduccionPersonajeDto } from '../../dto/catalogo/TraduccionPersonajeDto';
import type { FuenteTraduccionesModel } from '../../models/catalogo/FuenteTraduccionesModel';
import type { PersonajeModel } from '../../models/catalogo/PersonajeModel';
import type { TraduccionModel } from '../../models/catalogo/TraduccionModel';
import { noVacia, resultadoTraducciones, type ResultadoCopia } from '../../models/catalogo/sincronizaciones';
import { VERSIONES_LA_SECTA, conNombresDeLaSecta, traduccionDelOriginal, type VersionLaSecta } from '../../models/catalogo/versionesLaSecta';

const esperar = (ms: number) => new Promise<void>((resolver) => setTimeout(resolver, ms));

/** Las copias locales que usa: el catálogo (la base de la versión en inglés) y las traducciones. */
interface Copias {
  personajes: PersonajeModel;
  traducciones: TraduccionModel;
}

/**
 * La copia de las traducciones: las dos versiones de La Secta (ver versionesLaSecta).
 * Cada una sale de su base (un paquete de la fuente, o el catálogo ya copiado) con
 * los nombres cambiados; el paquete se guarda también tal cual, como base de las
 * traducciones que cada uno sube en su navegador. Los demás paquetes de la fuente no
 * se copian. Es una clase común de la sincronización del catálogo, no un servicio.
 */
export class CopiaTraducciones {
  constructor(
    private readonly fuente: FuenteTraduccionesModel,
    private readonly copias: Copias,
    private readonly pausaMs: number,
  ) {}

  /** Una versión que no se ha podido actualizar se queda con lo que tenía, y se sigue con la otra. */
  async copiar(): Promise<ResultadoCopia> {
    const copiadas: (number | null)[] = [];
    for (const version of VERSIONES_LA_SECTA) copiadas.push(await this.copiarVersion(version).catch((e) => this.fallida(version.idioma, e)));
    return resultadoTraducciones(VERSIONES_LA_SECTA.map((v) => v.idioma), copiadas);
  }

  /** Sustituye las traducciones de una versión (y las de su paquete, si lo tiene); devuelve cuántas son. */
  private async copiarVersion(version: VersionLaSecta): Promise<number> {
    const base = noVacia(await this.baseDe(version), 'sin traducciones');
    if (version.paquete) await this.guardar(version.paquete, base);
    await this.guardar(version.idioma, conNombresDeLaSecta(base, version));
    return base.length;
  }

  /** De dónde sale una versión: de su paquete en la fuente o, la del original, del catálogo ya copiado. */
  private async baseDe({ paquete }: VersionLaSecta): Promise<TraduccionPersonajeDto[]> {
    if (paquete === null) return (await this.copias.personajes.catalogo()).map(traduccionDelOriginal);
    await esperar(this.pausaMs);
    return this.fuente.traducciones(paquete.id, null);
  }

  private async guardar(idioma: IdiomaDto, traducciones: TraduccionPersonajeDto[]): Promise<void> {
    await this.copias.traducciones.guardarIdioma(idioma, new Date().toISOString());
    await this.copias.traducciones.reemplazarDeIdioma(idioma.id, [{ genero: null, traducciones }]);
  }

  private fallida(idioma: IdiomaDto, e: unknown): null {
    console.error(`[Sincronizacion] No se ha podido actualizar «${idioma.id}»:`, e);
    return null;
  }
}
