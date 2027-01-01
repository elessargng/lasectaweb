import { createContext, useContext } from 'react';
import { urlDelServidor } from '../../utils/api';
import { ESTILOS_MANO, ESTILOS_SILLA, type EstiloMano, type EstiloSilla } from '../marcas';
import { rgbDe } from './paleta';
import type { DefinicionSkin } from './tipos';

const url = (ruta: string) => `url("${urlDelServidor(ruta)}")`;

/**
 * Las variables CSS de las piezas de la sala que cambia una skin (fichas, sudario,
 * marcos de cámara, aro al hablar y halo de la plaza). Las leen botc.css y las fichas
 * con lo de siempre como respaldo: sin la variable, nada cambia. Van en <html> (ver
 * useAplicarSkin) o en el contenedor de una vista previa.
 */
export function variablesDePiezas(d: DefinicionSkin | undefined): [string, string][] {
  const v: [string, string][] = [];
  const f = d?.ficha;
  if (f?.anverso) v.push(['--skin-ficha-anverso', `${url(f.anverso)} center / cover no-repeat`]);
  if (f?.anversoViajero) v.push(['--skin-ficha-anverso-viajero', `${url(f.anversoViajero)} center / cover no-repeat`]);
  if (f?.reverso) v.push(['--skin-ficha-reverso', `${url(f.reverso)} center / cover no-repeat`]);
  if (f?.reversoMuerta) v.push(['--skin-ficha-reverso-muerta', `${url(f.reversoMuerta)} center / cover no-repeat`]);
  if (f?.marco) v.push(['--skin-ficha-marco', url(f.marco)]);
  if (f?.sudario) v.push(['--skin-sudario', url(f.sudario)]);
  const c = d?.camara;
  if (c?.marco) {
    v.push(['--skin-camara-marco', url(c.marco)]);
    v.push(['--skin-camara-corte', String(c.corte ?? 30)]);
    v.push(['--skin-camara-grosor', `${c.grosor ?? 8}px`]);
  }
  if (c?.borde) v.push(['--skin-camara-borde', c.borde]);
  if (c?.aro) {
    v.push(['--skin-aro', c.aro]);
    v.push(['--skin-aro-rgb', rgbDe(c.aro)]);
  }
  if (d?.plaza?.halo) v.push(['--skin-halo-rgb', rgbDe(d.plaza.halo)]);
  return v;
}

/** La silla de los asientos libres que pone la skin, si es una de las que hay. */
export function sillaDeSkin(d: DefinicionSkin | undefined): EstiloSilla | null {
  const silla = d?.plaza?.silla;
  return ESTILOS_SILLA.some((e) => e.id === silla && e.id !== 'azar') ? (silla as EstiloSilla) : null;
}

/** La mano levantada que impone la skin, si es una de las que hay. */
export function manoDeSkin(d: DefinicionSkin | undefined): EstiloMano | null {
  const mano = d?.mano;
  return ESTILOS_MANO.some((e) => e.id === mano && e.id !== 'azar') ? (mano as EstiloMano) : null;
}

/** La mano que impone la skin que se ve: con ella se pintan todas las manos levantadas (null: cada una la suya). */
export const ManoSkinContexto = createContext<EstiloMano | null>(null);
export const useManoSkin = () => useContext(ManoSkinContexto);

/** Las imágenes de la mano propia de la skin, por gesto, si trae una (null: ninguna). */
export function manosDeSkin(d: DefinicionSkin | undefined): Record<string, string> | null {
  return d?.manos && Object.keys(d.manos).length ? d.manos : null;
}

/** La mano propia de la skin que se ve: sus gestos mandan sobre el estilo en las manos levantadas (ver Mano, conSkin). */
export const ManosPropiasSkinContexto = createContext<Record<string, string> | null>(null);

/** Los colores de las velas del voto que pone la skin (sin ellos, los de siempre). */
export interface VelaSkin {
  cera?: string;
  llama?: string;
}
export const VelaSkinContexto = createContext<VelaSkin>({});
export const useVelaSkin = () => useContext(VelaSkinContexto);

/**
 * Las imágenes de la plaza que cambia la skin (nombre → ruta): las capas de la ciudad
 * del centro y la silla vacía vista desde cada ángulo; y, si su ciudad es otra, lo que
 * oye el lector de pantalla cuando anochece y amanece.
 */
export interface ImagenesSkin {
  ciudad: Record<string, string>;
  sillas: Record<string, string>;
  audiodescripcion?: { anochecer?: string; amanecer?: string };
}
export const ImagenesSkinContexto = createContext<ImagenesSkin>({ ciudad: {}, sillas: {} });
export const useImagenesSkin = () => useContext(ImagenesSkinContexto);
