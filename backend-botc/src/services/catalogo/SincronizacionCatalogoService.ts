import type { EstadoSincronizacionVisibleDto } from '../../dto/catalogo/EstadoSincronizacionVisibleDto';
import type { IdiomaDto } from '../../dto/catalogo/IdiomaDto';
import type { PersonajeDeFuenteDto } from '../../dto/catalogo/PersonajeDeFuenteDto';
import type { PersonajeGuardadoDto } from '../../dto/catalogo/PersonajeGuardadoDto';
import type { VarianteTraduccionesDto } from '../../dto/catalogo/VarianteTraduccionesDto';
import { archivoDeIcono, archivoPrevio, iconosDe, personajeAGuardar, type CopiaIcono, type IconoDeFuente } from '../../models/catalogo/iconos';
import { IDS_SINCRONIZACION, estadosVisibles, generosDe, noVacia, resultadoTraducciones } from '../../models/catalogo/sincronizaciones';
import type { IdSincronizacion, ResultadoCopia } from '../../models/catalogo/sincronizaciones';
import { RegistroSincronizaciones } from './RegistroSincronizaciones';
import { copiasDe, fuentesDe, tiemposDe, type PiezasSincronizacion } from './piezasSincronizacion';

const esperar = (ms: number) => new Promise<void>((resolver) => setTimeout(resolver, ms));

/**
 * El catálogo de personajes, sus traducciones y las reglas del Djinn: copia local
 * sincronizada con su fuente (Villacuervos, que solo trae los datos). Aquí se
 * decide todo: si la copia ha caducado, que con una fuente vacía no se toca nada,
 * qué iconos hay que descargar y qué idiomas se quedan como estaban.
 *
 * - Se sincronizan uno detrás de otro (así no se le pide todo a la vez) y de cada
 *   uno se apunta cómo ha ido (ver RegistroSincronizaciones), para avisar en la
 *   gestión; si falla, se sigue con la última copia buena.
 * - Los personajes y los idiomas que desaparezcan de la fuente no se borran (podría
 *   haber guiones que los usen). Las reglas del Djinn se sustituyen enteras.
 * - Un icono solo se vuelve a descargar si cambia su dirección en la fuente o falta
 *   el archivo; si el bueno o el malvado es el mismo que el de por defecto, se usa
 *   esa copia. Si la fuente no lo da, se queda el que hubiera.
 * - Los idiomas se piden de uno en uno (y, los que distinguen género, una vez por
 *   género), con una pausa entre peticiones.
 *
 * No sabe de cuándo se ejecuta (eso es de TareaProgramada).
 */
export class SincronizacionCatalogoService {
  private readonly fuentes: ReturnType<typeof fuentesDe>;
  private readonly copias: ReturnType<typeof copiasDe>;
  private readonly registro: RegistroSincronizaciones;
  private readonly tiempos: ReturnType<typeof tiemposDe>;
  private readonly copiar: Record<IdSincronizacion, () => Promise<ResultadoCopia>> = {
    personajes: () => this.copiarPersonajes(),
    traducciones: () => this.copiarTraducciones(),
    djinn: () => this.copiarDjinn(),
  };

  constructor(piezas: PiezasSincronizacion = {}) {
    this.fuentes = fuentesDe(piezas);
    this.copias = copiasDe(piezas);
    this.registro = new RegistroSincronizaciones(this.copias.estados);
    this.tiempos = tiemposDe(piezas);
  }

  /** Todo (o solo `cuales`); con soloSiCaducada, solo lo que esté caducado o no haya. */
  async sincronizar(soloSiCaducada: boolean, cuales: readonly IdSincronizacion[] = IDS_SINCRONIZACION): Promise<void> {
    for (const id of cuales) await this.registro.vigilar(id, () => this.copiarSiToca(id, soloSiCaducada));
  }

  /** Cómo ha ido cada sincronización, también las que aún no se han hecho nunca. */
  async estado(): Promise<EstadoSincronizacionVisibleDto[]> {
    return estadosVisibles(await this.copias.estados.estados());
  }

  private async copiarSiToca(id: IdSincronizacion, soloSiCaducada: boolean): Promise<ResultadoCopia | null> {
    if (soloSiCaducada && (await this.copias[id].vigente(this.tiempos.vigenciaMs))) return null;
    return this.copiar[id]();
  }

  private async copiarPersonajes(): Promise<ResultadoCopia> {
    const deLaFuente = noVacia(await this.fuentes.personajes.personajes(), 'la fuente no ha devuelto personajes');
    const previos = new Map((await this.copias.personajes.guardados()).map((p) => [p.id, p]));
    const ahora = new Date().toISOString();
    let descargados = 0;
    for (const p of deLaFuente) descargados += await this.copiarPersonaje(p, previos.get(p.id), ahora);
    return { resumen: `${deLaFuente.length} personajes, ${descargados} iconos descargados.`, problema: null };
  }

  /** Guarda el personaje con las copias de sus iconos; devuelve cuántos ha habido que descargar. */
  private async copiarPersonaje(p: PersonajeDeFuenteDto, previo: PersonajeGuardadoDto | undefined, ahora: string): Promise<number> {
    const [principal, ...variantes] = iconosDe(p, previo);
    const copias = [await this.copiarIcono(principal)];
    const elPrincipal = { ruta: copias[0].ruta, descargado: false };
    for (const v of variantes) copias.push(v.origen && v.origen === principal.origen ? elPrincipal : await this.copiarIcono(v));
    await this.copias.personajes.guardar(personajeAGuardar(p, copias, ahora));
    return copias.filter((c) => c.descargado).length;
  }

  /** La copia que ya hay vale si es del mismo origen y sigue ahí; si no, se descarga (y si no se puede, se queda la que hubiera). */
  private async copiarIcono(icono: IconoDeFuente): Promise<CopiaIcono> {
    if (!icono.origen) return { ruta: null, descargado: false };
    const previo = archivoPrevio(icono);
    if (previo && this.copias.iconos.existe(previo)) return { ruta: icono.rutaPrevia ?? null, descargado: false };
    const datos = await this.fuentes.personajes.icono(icono.origen).catch(() => null);
    if (!datos) return { ruta: icono.rutaPrevia ?? null, descargado: false };
    return { ruta: this.copias.iconos.guardar(archivoDeIcono(icono.personajeId, icono.origen, icono.sufijo), datos), descargado: true };
  }

  private async copiarTraducciones(): Promise<ResultadoCopia> {
    const idiomas = noVacia(await this.fuentes.traducciones.idiomas(), 'la fuente no ha devuelto idiomas');
    const copiadas: (number | null)[] = [];
    for (const idioma of idiomas) copiadas.push(await this.copiarIdioma(idioma).catch((e) => this.idiomaFallido(idioma, e)));
    return resultadoTraducciones(idiomas, copiadas);
  }

  /** Sustituye las traducciones de un idioma; devuelve cuántas son. */
  private async copiarIdioma(idioma: IdiomaDto): Promise<number> {
    const variantes = await this.variantesDe(idioma);
    await this.copias.traducciones.guardarIdioma(idioma, new Date().toISOString());
    await this.copias.traducciones.reemplazarDeIdioma(idioma.id, variantes);
    return variantes.reduce((n, v) => n + v.traducciones.length, 0);
  }

  /** Las traducciones de un idioma en la fuente: una variante por género si los distingue, o una sola. */
  private async variantesDe(idioma: IdiomaDto): Promise<VarianteTraduccionesDto[]> {
    const variantes: VarianteTraduccionesDto[] = [];
    for (const genero of generosDe(idioma)) {
      await esperar(this.tiempos.pausaMs);
      const error = `sin traducciones${genero ? ` (${genero})` : ''}`;
      variantes.push({ genero, traducciones: noVacia(await this.fuentes.traducciones.traducciones(idioma.id, genero), error) });
    }
    return variantes;
  }

  /** Un idioma que no se ha podido actualizar se queda con lo que tenía, y se sigue con los demás. */
  private idiomaFallido(idioma: IdiomaDto, e: unknown): null {
    console.error(`[Sincronizacion] No se ha podido actualizar «${idioma.id}»:`, e);
    return null;
  }

  private async copiarDjinn(): Promise<ResultadoCopia> {
    const reglas = noVacia(await this.fuentes.djinn.reglas(), 'la fuente no ha devuelto reglas del Djinn');
    await this.copias.djinn.reemplazarTodas(reglas, new Date().toISOString());
    return { resumen: `${reglas.length} reglas del Djinn.`, problema: null };
  }
}
