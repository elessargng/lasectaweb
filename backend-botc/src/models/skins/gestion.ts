import type { SkinGestionDto } from '../../dto/skins/SkinGestionDto';
import type { SkinGuardadaDto } from '../../dto/skins/SkinGuardadaDto';
import { cadenaDe, esIdSkin, idDeNombre, nombreDeSkin, SKIN_DE_SERIE, type CabeceraSkin, type SkinLeida } from './skins';

/** Lo que se pide no vale (el mensaje es para el usuario). */
export class SkinError extends Error {}

/** Una skin como está guardada y comprobada. */
export interface Leida {
  carpeta: SkinGuardadaDto;
  leida: SkinLeida;
}

/** Todas las skins, por su id. */
export type Leidas = Map<string, Leida>;

/** Lo que se puede cambiar de una skin del gestor (lo que no viene, se queda como está). */
export interface CambiosSkin {
  nombre?: unknown;
  hereda?: unknown;
  definicion?: unknown;
  publicada?: unknown;
}

/** La paleta de la de serie (sobre ella se mide el contraste de las demás). */
export function paletaDeSerie(todas: Leidas): Record<string, string> {
  const serie = todas.get(SKIN_DE_SERIE)?.leida;
  return serie && 'propia' in serie ? (serie.propia.paleta ?? {}) : {};
}

/** Las que heredan directamente de esa. */
export const hijasDe = (id: string, todas: Leidas): string[] =>
  [...todas.values()].filter((l) => l.leida.cabecera.hereda === id).map((l) => l.carpeta.id).sort();

/** Para el gestor: la de serie delante y las demás por nombre. */
export const ordenDelGestor = (a: SkinGestionDto, b: SkinGestionDto): number =>
  Number(b.id === SKIN_DE_SERIE) - Number(a.id === SKIN_DE_SERIE) || a.nombre.localeCompare(b.nombre, 'es');

/** Solo se cambian las del gestor: las que vienen con el código, no. */
export function editable(carpeta: SkinGuardadaDto): void {
  if (carpeta.origen !== 'local') throw new SkinError('Esta skin viene con el código: no se puede cambiar, pero sí clonarla o versionarla.');
}

/** No se borra una de la que heredan otras. */
export function sinHijas(id: string, todas: Leidas): void {
  const nombres = hijasDe(id, todas).map((h) => todas.get(h)!.leida.cabecera.nombre);
  if (nombres.length) throw new SkinError(`No se puede borrar: heredan de ella ${nombres.join(', ')}.`);
}

/** Esa skin, para copiarla (null si no existe): tiene que valer. */
export function clonable(id: string, todas: Leidas): Extract<SkinLeida, { propia: unknown }> | null {
  const origen = todas.get(id)?.leida;
  if (origen && 'error' in origen) throw new SkinError(`No se puede clonar: ${origen.error}`);
  return origen ?? null;
}

/** El nombre, limpio, si vale y no lo lleva otra (`salvo`: ella misma). */
export function nombreLibre(nombre: unknown, todas: Leidas, salvo?: string): string {
  const limpio = nombreDeSkin(nombre);
  if ('error' in limpio) throw new SkinError(limpio.error);
  const igual = (l: Leida) => l.carpeta.id !== salvo && l.leida.cabecera.nombre.toLowerCase() === limpio.nombre.toLowerCase();
  if ([...todas.values()].some(igual)) throw new SkinError('Ya hay una skin con ese nombre.');
  return limpio.nombre;
}

/** El id (la carpeta) de una nueva: el de su nombre o, si ya está, con un número. */
export function idLibre(nombre: string, todas: Leidas): string {
  const base = idDeNombre(nombre).slice(0, 56);
  let id = base;
  for (let n = 2; todas.has(id); n++) id = `${base}-${n}`;
  return id;
}

/** De quién hereda una nueva: una que exista. */
export function madreDeNueva(hereda: unknown, todas: Leidas): string {
  if (!esIdSkin(hereda) || !todas.has(hereda)) throw new SkinError('Esa skin no existe.');
  return hereda;
}

/** De quién puede heredar: una que exista y sin dar la vuelta (ni ella misma ni una de sus hijas). */
export function madreValida(id: string, hereda: unknown, todas: Leidas): string {
  const madre = madreDeNueva(hereda === null ? SKIN_DE_SERIE : hereda, todas);
  const cadena = cadenaDe(id, (x) => (x === id ? madre : todas.has(x) ? todas.get(x)!.leida.cabecera.hereda : undefined));
  if ('error' in cadena) throw new SkinError(cadena.error);
  return madre;
}

/** La cabecera de esa skin con lo que cambia (nombre, de quién hereda, si está publicada), ya comprobado. */
export function cabeceraCambiada(id: string, cambios: CambiosSkin, todas: Leidas): CabeceraSkin {
  const antes = todas.get(id)!.leida.cabecera;
  const nombre = cambios.nombre === undefined ? antes.nombre : nombreLibre(cambios.nombre, todas, id);
  const hereda = cambios.hereda === undefined ? antes.hereda : madreValida(id, cambios.hereda, todas);
  const { publicada = antes.publicada } = cambios;
  if (typeof publicada !== 'boolean') throw new SkinError('Di si la skin está publicada o no.');
  return { nombre, hereda, publicada };
}
