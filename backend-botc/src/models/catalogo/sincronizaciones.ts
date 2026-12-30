import type { EstadoSincronizacionDto } from '../../dto/catalogo/EstadoSincronizacionDto';
import type { EstadoSincronizacionVisibleDto } from '../../dto/catalogo/EstadoSincronizacionVisibleDto';
import type { IdiomaDto } from '../../dto/catalogo/IdiomaDto';
import { GENEROS, type Genero } from './Genero';

/** Las sincronizaciones del catálogo que se vigilan, con el nombre que se enseña. */
export const SINCRONIZACIONES = {
  personajes: 'Personajes',
  traducciones: 'Traducciones de los personajes',
  djinn: 'Reglas del Djinn',
} as const;
export type IdSincronizacion = keyof typeof SINCRONIZACIONES;

/** Todas, en el orden en que se hacen. */
export const IDS_SINCRONIZACION = Object.keys(SINCRONIZACIONES) as IdSincronizacion[];

/** Cómo ha ido una sincronización: lo que se cuenta en el log y, si aun sin error cuenta como fallo, por qué. */
export interface ResultadoCopia {
  resumen: string;
  problema: string | null;
}

/**
 * La copia local sigue valiendo si se sincronizó hace `vigenciaMs` o menos. Si
 * nunca se ha sincronizado (no hay nada), no vale.
 */
export function copiaVigente(ultima: Date | null, vigenciaMs: number, ahora = Date.now()): boolean {
  return !!ultima && ahora - ultima.getTime() <= vigenciaMs;
}

/** Lo que ha devuelto la fuente, si ha devuelto algo: con una lista vacía no se toca la copia (falla con ese error). */
export function noVacia<T>(lista: T[], error: string): T[] {
  if (lista.length === 0) throw new Error(error);
  return lista;
}

/** Mensaje de un error, con la causa de red si la hay («fetch failed (ENOTFOUND)»). */
export function mensajeDeError(e: unknown): string {
  if (!(e instanceof Error)) return String(e);
  const causa = (e as { cause?: { code?: string; message?: string } }).cause;
  const detalle = causa?.code || causa?.message;
  return (detalle ? `${e.message} (${detalle})` : e.message).slice(0, 500);
}

/** Todas las sincronizaciones vigiladas, también las que aún no se han hecho nunca. */
export function estadosVisibles(guardados: EstadoSincronizacionDto[]): EstadoSincronizacionVisibleDto[] {
  const porId = new Map(guardados.map((e) => [e.id, e]));
  return IDS_SINCRONIZACION.map((id) => ({
    id,
    nombre: SINCRONIZACIONES[id],
    ultimoIntento: porId.get(id)?.ultimoIntento ?? null,
    ultimoExito: porId.get(id)?.ultimoExito ?? null,
    error: porId.get(id)?.error ?? null,
  }));
}

/** En qué géneros se piden las traducciones de un idioma: en cada uno si los distingue, o sin género (null). */
export const generosDe = (idioma: IdiomaDto): (Genero | null)[] => (idioma.tieneGeneros ? [...GENEROS] : [null]);

/**
 * Cómo ha ido la copia de las traducciones: de cada idioma, cuántas se han copiado,
 * o null si no se ha podido (se queda como estaba, y cuenta como fallo).
 */
export function resultadoTraducciones(idiomas: IdiomaDto[], copiadas: (number | null)[]): ResultadoCopia {
  const fallidos = idiomas.filter((_, i) => copiadas[i] === null).map((idioma) => idioma.id).join(', ');
  const hechos = copiadas.filter((n) => n !== null);
  const total = hechos.reduce<number>((suma, n) => suma + (n ?? 0), 0);
  return {
    resumen: `${hechos.length} idiomas, ${total} traducciones` + (fallidos ? `; sin actualizar: ${fallidos}.` : '.'),
    problema: fallidos ? `No se han podido actualizar: ${fallidos}.` : null,
  };
}
