import type { DefinicionSkinDto } from '../../dto/skins/DefinicionSkinDto';
import { esObjeto } from './lectura';

/** Cuántas skins puede haber en una cadena de herencia (contando la de serie). */
const MAX_HERENCIA = 6;

/** Lo que no se hereda: es de cada skin. */
const NO_SE_HEREDA = ['descripcion', 'temporada'];
/** Lo que se hereda (o se cambia) entero, no por partes. */
const SE_HEREDA_ENTERO = ['fondo', 'resplandor', 'efectos'];

function fundir(base: Record<string, unknown>, encima: Record<string, unknown>): Record<string, unknown> {
  const r = { ...base };
  for (const [k, v] of Object.entries(encima)) r[k] = esObjeto(v) && esObjeto(r[k]) ? fundir(r[k] as Record<string, unknown>, v) : v;
  return r;
}

/** Lo que se ve de una skin que hereda de `base`: lo suyo encima de lo heredado, por partes. */
export function fusionar(base: DefinicionSkinDto, encima: DefinicionSkinDto): DefinicionSkinDto {
  const r: Record<string, unknown> = Object.fromEntries(Object.entries(base).filter(([k]) => !NO_SE_HEREDA.includes(k)));
  for (const [k, v] of Object.entries(encima)) {
    r[k] = !SE_HEREDA_ENTERO.includes(k) && esObjeto(v) && esObjeto(r[k]) ? fundir(r[k] as Record<string, unknown>, v) : v;
  }
  return r as DefinicionSkinDto;
}

/** Apunta en `de` de qué skin sale cada valor de `o` (lo que se hereda entero, sin entrar en él). */
function apuntar(de: Record<string, string>, o: Record<string, unknown>, { prefijo, id }: { prefijo: string; id: string }): void {
  for (const [k, v] of Object.entries(o)) {
    const clave = prefijo ? `${prefijo}.${k}` : k;
    if (!prefijo && NO_SE_HEREDA.includes(k)) continue;
    if (esObjeto(v) && !(!prefijo && SE_HEREDA_ENTERO.includes(k))) apuntar(de, v, { prefijo: clave, id });
    else de[clave] = id;
  }
}

/** De qué skin sale cada valor (clave con puntos, como «plaza.ciudad.sol») de lo que se hereda de esas capas. */
export function procedencias(capas: { id: string; definicion: DefinicionSkinDto }[]): Record<string, string> {
  const de: Record<string, string> = {};
  for (const c of capas) apuntar(de, c.definicion as Record<string, unknown>, { prefijo: '', id: c.id });
  return de;
}

type Madre = (id: string) => string | null | undefined;

/** Sube de madre en madre desde `actual`, con lo ya subido en `cadena` (vacía: es la skin por la que se pregunta). */
function subir(actual: string | null, madre: Madre, cadena: string[]): string[] | { error: string } {
  if (actual === null) return cadena;
  if (cadena.includes(actual)) return { error: `La herencia da la vuelta: ${[actual, ...cadena].join(' ← ')}.` };
  const siguiente = madre(actual);
  if (siguiente === undefined) return { error: cadena.length ? `Hereda de «${actual}», que no existe.` : 'Esa skin no existe.' };
  if (cadena.length + 1 > MAX_HERENCIA) return { error: `Como mucho ${MAX_HERENCIA - 1} skins una encima de otra.` };
  return subir(siguiente, madre, [actual, ...cadena]);
}

/**
 * La cadena de herencia de una skin: de la de serie hasta ella (sus ids), o por qué no
 * vale (una madre que no existe, un ciclo o demasiadas). `madre` da de quién hereda cada
 * una (null: de nadie; undefined: no existe).
 */
export function cadenaDe(id: string, madre: Madre): string[] | { error: string } {
  return subir(id, madre, []);
}
