import { AUDIO, color, esObjeto, fuente, IMAGEN, NoVale, numero, opcional, sinVacios, type Archivo } from './lectura';

/**
 * Con qué se leen las partes de la definición de una skin: cada campo, si viene, a su
 * manera; lo que no viene, no se guarda.
 */

/** Cuánto puede ocupar un texto (la descripción, la audiodescripción). */
export const MAX_DESCRIPCION = 300;

/** Con qué se lee una definición: cómo se comprueban sus archivos y la paleta sobre la que se mide el contraste. */
export interface Lectura {
  recurso: Archivo;
  paletaBase: Record<string, string>;
}

/** Una parte que es un objeto: si viene, se lee; si viene otra cosa, no vale. */
export const parte =
  <T>(clave: string, leer: (p: Record<string, unknown>, lectura: Lectura) => T) =>
  (v: unknown, lectura: Lectura): T | undefined => {
    if (v === undefined || v === null) return undefined;
    if (!esObjeto(v)) throw new NoVale(`«${clave}» no vale.`);
    return leer(v, lectura);
  };

/** Un texto corto, sin espacios de más (vacío: no se guarda); `error`, lo que se dice si no vale. */
export const texto = (v: unknown, error: string): string | undefined =>
  opcional(v, (x) => {
    if (typeof x !== 'string' || x.trim().length > MAX_DESCRIPCION) throw new NoVale(error);
    return x.trim() || undefined;
  });

/** Una de las opciones de una lista. */
export const unaDe = (v: unknown, opciones: readonly unknown[], error: string): string | undefined =>
  opcional(v, (x) => {
    if (!opciones.includes(x)) throw new NoVale(error);
    return x as string;
  });

/** Un sí o un no (el no, no se guarda). */
export const siONo = (v: unknown, error: string): true | undefined =>
  opcional(v, (x) => {
    if (typeof x !== 'boolean') throw new NoVale(error);
    return x || undefined;
  });

/** Un juego de imágenes, una por clave conocida (un gesto, una capa, un ángulo), y lo que se dice de él. */
export interface JuegoDeImagenes {
  claves: readonly string[];
  noVale: string;
  noTiene: (clave: string) => string;
  que: (clave: string) => string;
}

/** Las imágenes de un juego: las que vengan, de las claves que tiene. */
export function imagenesPorClave(v: unknown, juego: JuegoDeImagenes, recurso: Archivo): Record<string, string> | undefined {
  if (!esObjeto(v)) throw new NoVale(juego.noVale);
  const imagenes: Record<string, string> = {};
  for (const [clave, url] of Object.entries(v)) {
    if (!juego.claves.includes(clave)) throw new NoVale(juego.noTiene(clave));
    if (url) imagenes[clave] = recurso(url, juego.que(clave), IMAGEN);
  }
  return Object.keys(imagenes).length ? imagenes : undefined;
}

/** Cómo se lee un campo (con `que`, lo que se dice si no vale). */
export type Campo<T> = (v: unknown, recurso: Archivo) => T;

export const imagen = (que: string): Campo<string> => (v, recurso) => recurso(v, que, IMAGEN);
export const sonido = (que: string): Campo<string> => (v, recurso) => recurso(v, que, AUDIO);
export const letra = (que: string): Campo<string> => (v, recurso) => fuente(v, que, recurso);
export const deColor = (que: string): Campo<string> => (v) => color(v, que);
export const entre = (que: string, min: number, max: number): Campo<number> => (v) => numero(v, que, min, max);

/** Los campos de una parte, cada uno leído a su manera si viene; sin ninguno, nada. */
export function campos<F extends Record<string, Campo<unknown>>>(p: Record<string, unknown>, forma: F, recurso: Archivo) {
  const leidos = Object.entries(forma).map(([k, leer]) => [k, opcional(p[k], (x) => leer(x, recurso))]);
  return sinVacios(Object.fromEntries(leidos)) as { [K in keyof F]?: ReturnType<F[K]> } | undefined;
}
