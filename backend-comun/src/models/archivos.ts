import { formatoDeImagen, type FormatoImagen } from './imagenes';

/**
 * Los archivos que se reconocen por su contenido (no por su nombre ni por lo que diga
 * quien los manda): las imágenes de imagenes.ts, vídeos, sonidos y fuentes.
 */
export type FormatoArchivo = FormatoImagen | 'mp4' | 'webm' | 'mp3' | 'ogg' | 'woff2' | 'ttf' | 'otf';

/** Qué es cada formato, a grandes rasgos. */
export const TIPO_DE_FORMATO: Record<FormatoArchivo, 'imagen' | 'video' | 'audio' | 'fuente'> = {
  jpg: 'imagen',
  png: 'imagen',
  webp: 'imagen',
  gif: 'imagen',
  mp4: 'video',
  webm: 'video',
  mp3: 'audio',
  ogg: 'audio',
  woff2: 'fuente',
  ttf: 'fuente',
  otf: 'fuente',
};

/** Si los primeros bytes son esos. */
const empiezaPor = (datos: Buffer, bytes: number[]) => datos.length > 4 && datos.subarray(0, 4).equals(Buffer.from(bytes));
const cabecera = (datos: Buffer, texto: string) => datos.length > 4 && datos.toString('ascii', 0, 4) === texto;

/** Cómo se reconoce por sus primeros bytes cada formato que no es una imagen (en este orden). */
const FIRMAS: [FormatoArchivo, (datos: Buffer) => boolean][] = [
  // MP4 (y MOV, M4V): una caja «ftyp» al principio
  ['mp4', (datos) => datos.length > 12 && datos.toString('ascii', 4, 8) === 'ftyp'],
  // WebM (Matroska): la cabecera EBML
  ['webm', (datos) => empiezaPor(datos, [0x1a, 0x45, 0xdf, 0xa3])],
  ['ogg', (datos) => cabecera(datos, 'OggS')],
  ['woff2', (datos) => cabecera(datos, 'wOF2')],
  // TrueType (versión 1.0, o «true» en las de Apple) y OpenType con contornos CFF
  ['ttf', (datos) => empiezaPor(datos, [0, 1, 0, 0]) || cabecera(datos, 'true')],
  ['otf', (datos) => cabecera(datos, 'OTTO')],
  // MP3: con etiqueta ID3 o empezando por una trama (11 bits a 1)
  ['mp3', (datos) => datos.length > 3 && datos.toString('latin1', 0, 3) === 'ID3'],
  ['mp3', (datos) => datos.length > 2 && datos[0] === 0xff && (datos[1] & 0xe0) === 0xe0],
];

/** El formato de un archivo por sus primeros bytes, o null si no es ninguno de los conocidos. */
export function formatoDeArchivo(datos: Buffer): FormatoArchivo | null {
  return formatoDeImagen(datos) ?? FIRMAS.find(([, es]) => es(datos))?.[0] ?? null;
}

/** Qué archivos se admiten para algo: el tamaño máximo de cada formato, y qué se dice si no vale. */
export interface ReglaArchivo {
  maximos: Partial<Record<FormatoArchivo, number>>;
  noValido: string;
  demasiadoGrande: string;
}

/** Si el archivo cumple la regla: su formato, o por qué no vale. */
export function comprobarArchivo(datos: Buffer, regla: ReglaArchivo): { formato: FormatoArchivo } | { error: string } {
  const formato = formatoDeArchivo(datos);
  const maximo = formato ? regla.maximos[formato] : undefined;
  if (!formato || maximo === undefined) return { error: regla.noValido };
  if (datos.length > maximo) return { error: regla.demasiadoGrande };
  return { formato };
}
