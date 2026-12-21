import { fondoDeSerie } from './skins/deSerie';

/**
 * Los fondos de la sala que elige cada uno para sí (Preferencias > Interfaz):
 * el del guion (o el que ha puesto el narrador), o siempre uno fijo. Están en
 * public/fondos, salvo el de La Secta, que es el de la skin de serie.
 */

/** Los fondos, en el orden en que salen en las preferencias. */
export const FONDOS = [
  {
    id: 'guion',
    nombre: 'El del guion',
    descripcion: 'El que trae el guion o pone el narrador; si no hay, el de La Secta.',
  },
  { id: 'botc', nombre: 'botc.app', descripcion: 'El grimorio de botc.app.', ruta: '/fondos/botc.webp' },
  { id: 'laSecta', nombre: 'La Secta', descripcion: 'El sello de La Secta.' },
  {
    id: 'laSectaEstrella',
    nombre: 'La Secta, con estrella',
    descripcion: 'El sello de La Secta sobre una estrella con runas.',
    ruta: '/fondos/la-secta-estrella.webp',
  },
  {
    id: 'laSectaLaton',
    nombre: 'La Secta, de latón',
    descripcion: 'El sello de La Secta en un marco de latón.',
    ruta: '/fondos/la-secta-laton.webp',
  },
  {
    id: 'laSectaVioleta',
    nombre: 'La Secta, violeta',
    descripcion: 'El sello de La Secta sobre piedra violeta.',
    ruta: '/fondos/la-secta-violeta.webp',
  },
] as const;

export type PreferenciaFondo = (typeof FONDOS)[number]['id'];
export const FONDO_DEFECTO: PreferenciaFondo = 'guion';
export const esPreferenciaFondo = (v: unknown): v is PreferenciaFondo => FONDOS.some((f) => f.id === v);

/** Si ese fondo es un vídeo (el narrador puede poner uno de la Biblioteca): por su extensión. */
export const esFondoVideo = (ruta: string | null | undefined): boolean => !!ruta && /\.(mp4|webm)(\?|#|$)/i.test(ruta);

/**
 * La imagen (o el vídeo: ver esFondoVideo) que se ve de fondo: con «El del guion», la de la sala (`deLaSala`, ya
 * con su dirección completa) o, si no tiene, la de La Secta (la de la skin de serie:
 * '' hasta que llega); si no, la elegida.
 */
export function rutaFondo(preferencia: PreferenciaFondo, deLaSala: string | null): string {
  const elegido = FONDOS.find((f) => f.id === preferencia);
  if (elegido && 'ruta' in elegido) return elegido.ruta;
  if (preferencia === 'laSecta') return fondoDeSerie();
  return deLaSala ?? fondoDeSerie();
}
