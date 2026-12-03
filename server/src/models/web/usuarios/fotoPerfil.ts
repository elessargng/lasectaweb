import type { ReglaImagen } from '../../comun/imagenes';

/**
 * La foto de perfil que se sube: una imagen de verdad (nunca SVG, que puede llevar
 * scripts). El cliente la manda ya reducida (150 px, JPEG), así que sobra margen.
 */
export const FOTO_PERFIL: ReglaImagen = {
  maximos: { jpg: 1024 * 1024, png: 1024 * 1024, webp: 1024 * 1024, gif: 1024 * 1024 },
  noValida: 'La foto de perfil no es válida (JPEG, PNG, WebP o GIF).',
  demasiadoGrande: 'La foto de perfil es demasiado grande (máximo 1 MB).',
};
