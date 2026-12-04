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

/** El formato de un archivo por sus primeros bytes, o null si no es ninguno de los conocidos. */
export function formatoDeArchivo(datos: Buffer): FormatoArchivo | null {
  const imagen = formatoDeImagen(datos);
  if (imagen) return imagen;
  // MP4 (y MOV, M4V): una caja «ftyp» al principio
  if (datos.length > 12 && datos.toString('ascii', 4, 8) === 'ftyp') return 'mp4';
  // WebM (Matroska): la cabecera EBML
  if (datos.length > 4 && datos.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]))) return 'webm';
  if (datos.length > 4 && datos.toString('ascii', 0, 4) === 'OggS') return 'ogg';
  if (datos.length > 4 && datos.toString('ascii', 0, 4) === 'wOF2') return 'woff2';
  // TrueType (versión 1.0, o «true» en las de Apple) y OpenType con contornos CFF
  if (datos.length > 4 && (datos.subarray(0, 4).equals(Buffer.from([0, 1, 0, 0])) || datos.toString('ascii', 0, 4) === 'true')) return 'ttf';
  if (datos.length > 4 && datos.toString('ascii', 0, 4) === 'OTTO') return 'otf';
  // MP3: con etiqueta ID3 o empezando por una trama (11 bits a 1)
  if (datos.length > 3 && datos.toString('latin1', 0, 3) === 'ID3') return 'mp3';
  if (datos.length > 2 && datos[0] === 0xff && (datos[1] & 0xe0) === 0xe0) return 'mp3';
  return null;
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
