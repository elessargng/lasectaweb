import { clave, type MedidasArchivo } from './medidas';

/**
 * Las reglas de tamaño de los servidores (decididas el 2026-12-15), sobre lo que mide
 * medidas.ts: clases de 100 líneas como mucho, funciones de 10 (en controladores,
 * repositorios y base de datos se admiten algunas, justificadas una a una) y de 4
 * parámetros, y no más de 100 líneas de código fuera de las clases por archivo (si
 * hay más, hay que agruparlas mejor, cada clase con una sola responsabilidad).
 */

export const MAX_LINEAS_CLASE = 100;
export const MAX_LINEAS_FUNCION = 10;
export const MAX_PARAMETROS = 4;
export const MAX_CODIGO_SUELTO = 100;

/** Las clases de más de 100 líneas (archivo:Clase), ordenadas. */
export function clasesLargas(medidas: MedidasArchivo[]): string[] {
  return medidas.flatMap((m) => m.clases).filter((c) => c.lineas > MAX_LINEAS_CLASE).map(clave).sort();
}

/** Las funciones de más de 4 parámetros (archivo:nombre), ordenadas. */
export function muchosParametros(medidas: MedidasArchivo[]): string[] {
  return medidas.flatMap((m) => m.funciones).filter((f) => f.parametros > MAX_PARAMETROS).map(clave).sort();
}

/** Los archivos (salvo los de las carpetas `excluidas`) con más de 100 líneas de código fuera de las clases. */
export function codigoSueltoLargo(medidas: MedidasArchivo[], excluidas: string[] = []): string[] {
  const excluido = (archivo: string) => excluidas.some((carpeta) => archivo.startsWith(`${carpeta}/`));
  return medidas.filter((m) => m.codigoSuelto > MAX_CODIGO_SUELTO && !excluido(m.archivo)).map((m) => m.archivo).sort();
}

/** Las funciones de más de 10 líneas que no están justificadas (por su clave), agrupadas por archivo. */
export function funcionesLargas(medidas: MedidasArchivo[], justificadas: Record<string, string>): Record<string, string[]> {
  const porArchivo: Record<string, string[]> = {};
  for (const f of medidas.flatMap((m) => m.funciones)) {
    if (f.lineas <= MAX_LINEAS_FUNCION || clave(f) in justificadas) continue;
    (porArchivo[f.archivo] ??= []).push(f.nombre);
  }
  return ordenadas(porArchivo);
}

/** Las justificaciones que no valen: sin motivo, fuera de las carpetas `permitidas` o de una función que ya no es larga. */
export function justificacionesMal(medidas: MedidasArchivo[], justificadas: Record<string, string>, permitidas: string[]): string[] {
  const largas = new Set(medidas.flatMap((m) => m.funciones).filter((f) => f.lineas > MAX_LINEAS_FUNCION).map(clave));
  const permitida = (k: string) => permitidas.some((carpeta) => k.startsWith(`${carpeta}/`));
  return Object.entries(justificadas)
    .filter(([k, motivo]) => !motivo.trim() || !permitida(k) || !largas.has(k))
    .map(([k]) => k);
}

/** El mismo registro, con las claves y cada lista ordenadas (para compararlo con toEqual). */
function ordenadas(registro: Record<string, string[]>): Record<string, string[]> {
  return Object.fromEntries(Object.keys(registro).sort().map((k) => [k, [...registro[k]].sort()]));
}
