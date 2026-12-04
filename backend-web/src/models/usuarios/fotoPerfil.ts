import { comprobarImagen, leerDataUrl, type FormatoImagen, type ReglaImagen } from '@lasecta/backend-comun/models/imagenes';

/**
 * La foto de perfil que se sube: una imagen de verdad (nunca SVG, que puede llevar
 * scripts). El cliente la manda ya reducida (150 px, JPEG), así que sobra margen.
 */
export const FOTO_PERFIL: ReglaImagen = {
  maximos: { jpg: 1024 * 1024, png: 1024 * 1024, webp: 1024 * 1024, gif: 1024 * 1024 },
  noValida: 'La foto de perfil no es válida (JPEG, PNG, WebP o GIF).',
  demasiadoGrande: 'La foto de perfil es demasiado grande (máximo 1 MB).',
};

/**
 * La foto de perfil que llega: si es una imagen (data URL), comprobada y con su
 * formato, para guardarla; null si no lo es (uno de los avatares de la web, que se
 * guarda como viene).
 */
export function fotoPorGuardar(foto: string): { formato: FormatoImagen; datos: Buffer } | null {
  const imagen = leerDataUrl(foto);
  if (!imagen) return null;
  const comprobada = comprobarImagen(imagen.datos, FOTO_PERFIL);
  if ('error' in comprobada) throw new Error(comprobada.error);
  return { formato: comprobada.formato, datos: imagen.datos };
}
