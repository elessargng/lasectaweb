import { urlDelServidor } from '../../utils/api';

/**
 * Las imágenes de los efectos propios de las skins (ver CapaEfectos): se piden una vez
 * por ruta y, hasta que cargan, no se pintan (la partícula sigue moviéndose sin verse).
 */
const imagenes = new Map<string, HTMLImageElement>();

/** La imagen de esa ruta si ya ha cargado; si no, la pide y devuelve null. */
export function imagenEfecto(ruta: string): HTMLImageElement | null {
  let img = imagenes.get(ruta);
  if (!img) {
    img = new Image();
    img.decoding = 'async';
    img.src = urlDelServidor(ruta);
    imagenes.set(ruta, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}
