import type { DefinicionSkin } from './tipos';

/**
 * Cómo hereda una skin de otra (lo mismo que fusionar en backend-botc/src/models/skins/skins.ts):
 * lo suyo encima de lo heredado, por partes; el fondo, los efectos y el resplandor, enteros;
 * la descripción y la temporada son de cada una.
 */
const NO_SE_HEREDA = ['descripcion', 'temporada'];
const SE_HEREDA_ENTERO = ['fondo', 'resplandor', 'efectos'];
/** La skin de serie (skins/default): de ella heredan todas. */
export const SKIN_DE_SERIE = 'default';

const esObjeto = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

function fundir(base: Record<string, unknown>, encima: Record<string, unknown>): Record<string, unknown> {
  const r = { ...base };
  for (const [k, v] of Object.entries(encima)) r[k] = esObjeto(v) && esObjeto(r[k]) ? fundir(r[k] as Record<string, unknown>, v) : v;
  return r;
}

export function fusionar(base: DefinicionSkin, encima: DefinicionSkin): DefinicionSkin {
  const r: Record<string, unknown> = Object.fromEntries(Object.entries(base).filter(([k]) => !NO_SE_HEREDA.includes(k)));
  for (const [k, v] of Object.entries(encima)) {
    r[k] = !SE_HEREDA_ENTERO.includes(k) && esObjeto(v) && esObjeto(r[k]) ? fundir(r[k] as Record<string, unknown>, v) : v;
  }
  return r as DefinicionSkin;
}

/** Lo heredado sin lo que viene de la de serie (la sala ya lo tiene como respaldo): como lo vería la sala. */
export function sinLoDeSerie(heredada: DefinicionSkin, procedencia: Record<string, string>): DefinicionSkin {
  const quitar = (o: Record<string, unknown>, prefijo: string): Record<string, unknown> => {
    const r: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(o)) {
      const clave = prefijo ? `${prefijo}.${k}` : k;
      if (esObjeto(v) && !(!prefijo && SE_HEREDA_ENTERO.includes(k))) {
        const dentro = quitar(v, clave);
        if (Object.keys(dentro).length) r[k] = dentro;
      } else if (procedencia[clave] !== SKIN_DE_SERIE) r[k] = v;
    }
    return r;
  };
  return quitar(heredada as Record<string, unknown>, '') as DefinicionSkin;
}
