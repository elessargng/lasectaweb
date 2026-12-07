import { urlDelServidor } from '../../utils/api';

/**
 * Los archivos de la skin de serie (skins/default en el repositorio, servidos por
 * Clocktower online): lo que se ve y se oye en la sala si la skin no lo cambia.
 */
export const archivoDeSerie = (ruta: string): string => urlDelServidor(`/skins-archivos/default/${ruta}`);

/** Las imágenes de serie que usa botc.css (el sudario y las aves de la ciudad), en variables de <html>. */
const VARIABLES_CSS: [string, string][] = [
  ['--serie-sudario', 'ficha/sudario.webp'],
  ['--serie-cuervo', 'ciudad/cuervo.webp'],
  ['--serie-golondrina', 'ciudad/golondrina.webp'],
];
if (typeof document !== 'undefined') {
  for (const [variable, ruta] of VARIABLES_CSS) document.documentElement.style.setProperty(variable, `url("${archivoDeSerie(ruta)}")`);
}
