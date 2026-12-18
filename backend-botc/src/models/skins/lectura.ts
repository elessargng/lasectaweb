import type { FormatoArchivo } from '@lasecta/backend-comun/models/archivos';

/**
 * Lo básico para leer y validar la definición de una skin (skins.ts y ventanas.ts):
 * colores, números, fuentes, archivos y contraste. Se corta en el primer error (NoVale).
 */

/** Los formatos que admite cada clase de recurso. */
export const IMAGEN: FormatoArchivo[] = ['webp', 'png', 'jpg', 'gif'];
/** Los iconos: también SVG (se pintan del color del texto, como máscara). */
export const ICONO: FormatoArchivo[] = ['svg', 'webp', 'png'];
export const VIDEO: FormatoArchivo[] = ['mp4', 'webm'];
export const AUDIO: FormatoArchivo[] = ['mp3', 'ogg'];
export const FUENTE: FormatoArchivo[] = ['woff2', 'ttf', 'otf'];

/** Las letras que ya tiene la sala (botc.html): una skin puede usarlas por su nombre, sin subirlas. */
export const FUENTES_SALA = ['Dum1', 'Cinzel', 'Crimson Text', 'Teutonic No1'] as const;

/**
 * Una pieza de la skin que es un archivo: dónde va en la definición y el nombre (sin
 * extensión, relativo a la skin) que toma un archivo subido para ella.
 */
export interface Pieza {
  ruta: string[];
  nombre: string;
  formatos: FormatoArchivo[];
}

export const pieza = (ruta: string[], nombre: string, formatos: FormatoArchivo[]): Pieza => ({ ruta, nombre, formatos });

/** Cómo se comprueba un archivo de la definición (su nombre en la carpeta, o la ruta pública ya resuelta). */
export type Archivo = (v: unknown, que: string, formatos: FormatoArchivo[]) => string;

/** Un error de validación: se corta en el primero. */
export class NoVale extends Error {}

export const esObjeto = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

export function color(v: unknown, que: string): string {
  if (typeof v !== 'string' || !/^#[0-9a-f]{6}$/i.test(v)) throw new NoVale(`${que}: tiene que ser un color como #1a2b3c.`);
  return v.toLowerCase();
}

export function numero(v: unknown, que: string, min: number, max: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max) throw new NoVale(`${que}: tiene que ser un número entre ${min} y ${max}.`);
  return v;
}

/** Una fuente: una de las de la sala (por su nombre) o un archivo. */
export function fuente(v: unknown, que: string, recurso: Archivo): string {
  return (FUENTES_SALA as readonly unknown[]).includes(v) ? (v as string) : recurso(v, que, FUENTE);
}

/** Copia solo lo que tiene valor (los opcionales que no vienen no se guardan). */
export function sinVacios<T extends Record<string, unknown>>(o: T): T | undefined {
  const limpio = Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;
  return Object.keys(limpio).length ? limpio : undefined;
}

export const opcional = <T>(v: unknown, leer: (v: unknown) => T): T | undefined => (v === undefined || v === null || v === '' ? undefined : leer(v));

/** Luminancia relativa (WCAG) de un color #rrggbb. */
function luminancia(hex: string): number {
  const canal = (i: number) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * canal(1) + 0.7152 * canal(3) + 0.0722 * canal(5);
}

/** El contraste (WCAG) entre dos colores #rrggbb: de 1 a 21. */
export function contraste(a: string, b: string): number {
  const [l1, l2] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

/** El texto tiene que leerse sobre su fondo (AA: 4,5), si están los dos. */
export function exigirContraste(texto: string | undefined, fondo: string | undefined, que: string): void {
  if (!texto || !fondo) return;
  const c = contraste(texto, fondo);
  if (c < 4.5) throw new NoVale(`${que} no se lee bien (contraste ${c.toFixed(1)}; hace falta al menos 4,5).`);
}
