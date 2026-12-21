import type { ReglaArchivo } from '@lasecta/backend-comun/models/archivos';
import type { ReglaImagen } from '@lasecta/backend-comun/models/imagenes';

const MB = 1024 * 1024;

/**
 * Los avatares que sube cada participante solo para la sala (su perfil de la web
 * no cambia). El cliente reduce antes las fotos (256 px, JPEG); los GIF animados
 * van tal cual (reducirlos los dejaría quietos), así que pueden pesar más.
 */
export const AVATAR_SALA: ReglaImagen = {
  maximos: { jpg: 200 * 1024, gif: 1.5 * MB },
  noValida: 'La imagen no es válida.',
  demasiadoGrande: 'La imagen es demasiado grande.',
};

/** Los fondos de la sala que sube el narrador: solo imágenes. */
export const FONDO_SALA: ReglaImagen = {
  maximos: { jpg: 6 * MB, png: 6 * MB, webp: 6 * MB },
  noValida: 'La imagen no es válida (JPEG, PNG o WebP).',
  demasiadoGrande: 'La imagen es demasiado grande (máximo 6 MB).',
};

/**
 * Los fondos de la sala que el narrador elige de la Biblioteca: las mismas imágenes o un
 * vídeo (como los de las skins: cada uno se lo descarga al entrar, así que no puede pesar mucho).
 */
export const FONDO_SALA_BIBLIOTECA: ReglaArchivo = {
  maximos: { ...FONDO_SALA.maximos, mp4: 15 * MB, webm: 15 * MB },
  noValido: 'Ese documento no vale de fondo: tiene que ser una imagen (JPEG, PNG o WebP) o un vídeo (MP4 o WebM).',
  demasiadoGrande: 'Ese documento es demasiado grande para un fondo (imágenes hasta 6 MB y vídeos hasta 15).',
};
