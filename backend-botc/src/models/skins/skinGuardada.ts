import type { DatosSkinDto } from '../../dto/skins/DatosSkinDto';
import type { DefinicionSkinDto } from '../../dto/skins/DefinicionSkinDto';
import type { SkinGuardadaDto } from '../../dto/skins/SkinGuardadaDto';
import { SKIN_DE_SERIE } from './catalogoDeSkin';
import { prepararDefinicion } from './leerDefinicion';
import { archivoRelativo, archivosDe } from './piezas';

/** Cuánto puede ocupar el nombre. */
const MAX_NOMBRE = 60;

/** El nombre limpio (sin espacios de más), o por qué no vale. */
export function nombreDeSkin(valor: unknown): { nombre: string } | { error: string } {
  const nombre = typeof valor === 'string' ? valor.trim().replace(/\s+/g, ' ') : '';
  if (!nombre) return { error: 'La skin necesita un nombre.' };
  if (nombre.length > MAX_NOMBRE) return { error: `El nombre de la skin puede tener como mucho ${MAX_NOMBRE} caracteres.` };
  return { nombre };
}

/** Lo que dice una skin guardada además de lo que cambia: su nombre, de quién hereda y si está publicada. */
export interface CabeceraSkin {
  nombre: string;
  /** De quién hereda (null: nadie, solo la de serie). */
  hereda: string | null;
  publicada: boolean;
}

/** Una skin guardada, comprobada: su cabecera y lo que cambia ella (con los archivos relativos a ella). */
export type SkinLeida = { cabecera: CabeceraSkin; propia: DefinicionSkinDto } | { cabecera: CabeceraSkin; error: string };

/** El id de una skin: minúsculas, números y guiones. */
export const esIdSkin = (v: unknown): v is string => typeof v === 'string' && /^[a-z0-9][a-z0-9-]{0,59}$/.test(v);

/** Un id a partir del nombre de la skin: sin tildes, en minúsculas y con guiones. */
export function idDeNombre(nombre: string): string {
  const sinTildes = nombre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const id = sinTildes.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '');
  return id || 'skin';
}

type Guardada = Pick<SkinGuardadaDto, 'id' | 'datos' | 'error' | 'archivos'>;

/** La cabecera de lo guardado: lo que no vale, como si no viniera. */
function cabeceraDe({ id, datos }: Guardada): CabeceraSkin {
  const deSerie = id === SKIN_DE_SERIE;
  const limpio = datos.nombre === undefined ? { nombre: id } : nombreDeSkin(datos.nombre);
  return {
    nombre: 'nombre' in limpio ? limpio.nombre : id,
    hereda: deSerie ? null : esIdSkin(datos.hereda) ? datos.hereda : SKIN_DE_SERIE,
    publicada: !deSerie && datos.publicada === true,
  };
}

/** Por qué no vale su cabecera (el nombre, de quién hereda o si está publicada), si no vale. */
function errorDeCabecera({ nombre, hereda, publicada }: Guardada['datos']): string | undefined {
  const limpio = nombre === undefined ? null : nombreDeSkin(nombre);
  if (limpio && 'error' in limpio) return limpio.error;
  if (hereda !== undefined && hereda !== null && !esIdSkin(hereda)) return 'De quién hereda: el id de otra skin.';
  return publicada !== undefined && typeof publicada !== 'boolean' ? 'Publicada: true o false.' : undefined;
}

/** Lo que cambia ella, comprobado (y que sus archivos están), o por qué no vale. */
function propiaDe(guardada: Guardada, paletaBase: Record<string, string>): { propia: DefinicionSkinDto } | { error: string } {
  const { nombre: _nombre, hereda: _hereda, publicada: _publicada, ...definicion } = guardada.datos;
  const preparada = prepararDefinicion(definicion, archivoRelativo, guardada.id === SKIN_DE_SERIE ? {} : paletaBase);
  if ('error' in preparada) return { error: preparada.error };
  const falta = archivosDe(preparada.definicion).find((a) => !(a in guardada.archivos));
  return falta ? { error: `Falta el archivo ${falta}.` } : { propia: preparada.definicion };
}

/**
 * Comprueba lo que guarda una skin (y que sus archivos están), con el contraste medido
 * encima de `paletaBase` (la de la de serie). Una que no vale dice por qué.
 */
export function validarSkin(guardada: Guardada, paletaBase: Record<string, string> = {}): SkinLeida {
  const porDefecto: CabeceraSkin = { nombre: guardada.id, hereda: guardada.id === SKIN_DE_SERIE ? null : SKIN_DE_SERIE, publicada: false };
  if (guardada.error) return { cabecera: porDefecto, error: guardada.error };
  const cabecera = cabeceraDe(guardada);
  const error = errorDeCabecera(guardada.datos);
  return error ? { cabecera, error } : { cabecera, ...propiaDe(guardada, paletaBase) };
}

/** Lo que se guarda de una skin: su cabecera y lo que cambia (de quién hereda, solo si no es de la de serie). */
export function datosDeSkin(cabecera: CabeceraSkin, propia: DefinicionSkinDto): DatosSkinDto {
  return {
    nombre: cabecera.nombre,
    ...(cabecera.hereda && cabecera.hereda !== SKIN_DE_SERIE ? { hereda: cabecera.hereda } : {}),
    publicada: cabecera.publicada,
    ...propia,
  };
}
