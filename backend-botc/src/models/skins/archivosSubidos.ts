import type { DefinicionSkinDto } from '../../dto/skins/DefinicionSkinDto';
import type { SkinGuardadaDto } from '../../dto/skins/SkinGuardadaDto';
import { archivosDe, mapearArchivos } from './skins';

/** Lo suyo de una skin con cada archivo en su sitio, y lo que hay que hacer en su carpeta para que sea así. */
export interface ArchivosColocados {
  /** Lo suyo, con los archivos recién subidos ya con el nombre de su pieza. */
  propia: DefinicionSkinDto;
  /** Los recién subidos que se quedan: de qué nombre a cuál. */
  movidos: [string, string][];
  /** Los que ya no usa (también los subidos que no se quedaron). */
  sobran: string[];
}

/** El nombre de esa pieza para ese archivo: si otra pieza ya lo usa, con un número detrás. Queda usado. */
function nombreDePieza(pieza: string, archivo: string, usados: Set<string>): string {
  const ext = archivo.slice(archivo.lastIndexOf('.') + 1);
  let destino = `${pieza}.${ext}`;
  for (let n = 2; usados.has(destino); n++) destino = `${pieza}-${n}.${ext}`;
  usados.add(destino);
  return destino;
}

/**
 * Al guardar lo suyo de una skin (con sus archivos relativos): cada archivo recién
 * subido toma el nombre de su pieza y los que ya no usa sobran.
 */
export function colocarArchivos(definicion: DefinicionSkinDto, carpeta: SkinGuardadaDto): ArchivosColocados {
  const subidos = new Set(carpeta.subidos);
  const usados = new Set(archivosDe(definicion).filter((a) => !subidos.has(a)));
  const movidos: [string, string][] = [];
  const mover = (de: string, a: string) => (movidos.push([de, a]), a);
  const propia = mapearArchivos(definicion, (v, p) => (subidos.has(v) ? mover(v, nombreDePieza(p.nombre, v, usados)) : v));
  const movidosDe = new Set(movidos.map(([de]) => de));
  return { propia, movidos, sobran: Object.keys(carpeta.archivos).filter((a) => !usados.has(a) && !movidosDe.has(a)) };
}
