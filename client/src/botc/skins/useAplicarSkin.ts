import { useEffect, useState } from 'react';
import { urlDelServidor } from '../../utils/api';
import { variablesDePaleta } from './paleta';
import { variablesDePiezas } from './variables';
import type { Skin } from './tipos';

/** Los nombres con los que se cargan las fuentes de una skin. */
const FUENTE_TITULOS = 'Skin Titulos';
const FUENTE_ROTULOS = 'Skin Rotulos';
/** Lo que se pone detrás de cada una, por si no carga (las de siempre). */
const RESPALDO_TITULOS = '"Dum1", "Cinzel", serif';
const RESPALDO_ROTULOS = '"Cinzel", "Crimson Text", serif';

/** Carga una fuente (WOFF2, TTF u OTF) con ese nombre; al terminar, la quita. */
function useFuente(nombre: string, url: string | undefined): boolean {
  const [cargada, setCargada] = useState<string | null>(null);
  useEffect(() => {
    if (!url) return;
    const fuente = new FontFace(nombre, `url("${urlDelServidor(url)}")`);
    let vivo = true;
    fuente
      .load()
      .then(() => {
        if (!vivo) return;
        document.fonts.add(fuente);
        setCargada(url);
      })
      .catch(() => {});
    return () => {
      vivo = false;
      document.fonts.delete(fuente);
    };
  }, [nombre, url]);
  return !!url && cargada === url;
}

/**
 * Pone en <html> lo que cambia la skin en toda la sala: la paleta (cada color y su
 * triplete, ver paleta.ts), las fuentes de los títulos y de los rótulos, el velo
 * del fondo y las piezas (fichas, marcos de cámara, halo: ver variables.ts). Al cambiar de skin o salir de la sala, se quita todo. (El fondo lo pone
 * SalaJuego con los demás: ver fondoDeSkin.)
 */
export function useAplicarSkin(skin: Skin | null): void {
  const d = skin?.definicion;
  const titulos = useFuente(FUENTE_TITULOS, d?.fuentes?.titulos);
  const rotulos = useFuente(FUENTE_ROTULOS, d?.fuentes?.rotulos);

  const variables: [string, string][] = [
    ...variablesDePaleta(d?.paleta ?? {}),
    ...variablesDePiezas(d),
    ...(titulos ? [['--font-display', `"${FUENTE_TITULOS}", ${RESPALDO_TITULOS}`] as [string, string]] : []),
    ...(rotulos ? [['--font-ui', `"${FUENTE_ROTULOS}", ${RESPALDO_ROTULOS}`] as [string, string]] : []),
    ...(d?.fondo?.velo !== undefined ? [['--sala-velo', String(d.fondo.velo)] as [string, string]] : []),
  ];
  // Con paleta propia, <html data-skin-paleta>: lo que aún lleva el latón escrito a mano
  // en las piezas compartidas con la web (piezas.css) lo cambia botc.css solo entonces
  const conPaleta = Object.keys(d?.paleta ?? {}).length > 0;
  useEffect(() => {
    document.documentElement.toggleAttribute('data-skin-paleta', conPaleta);
    return () => document.documentElement.removeAttribute('data-skin-paleta');
  }, [conPaleta]);

  // Una clave con todo: el efecto solo se repite si algo cambia
  const clave = JSON.stringify(variables);
  useEffect(() => {
    const lista = JSON.parse(clave) as [string, string][];
    const estilo = document.documentElement.style;
    for (const [nombre, valor] of lista) estilo.setProperty(nombre, valor);
    return () => {
      for (const [nombre] of lista) estilo.removeProperty(nombre);
    };
  }, [clave]);
}

/**
 * El fondo que pone la skin, si pone uno: la imagen (también animada) o, si es un
 * vídeo, su fotograma fijo como imagen (el vídeo va por FondoVideo, encima). Con
 * `quieto` (menos movimiento o sin efectos animados), un vídeo se queda en su
 * fotograma fijo y no se reproduce.
 */
export function fondoDeSkin(skin: Skin | null): { imagen: string | null; video: string | null; poster: string | null } | null {
  const fondo = skin?.definicion.fondo;
  if (!fondo) return null;
  const poster = fondo.poster ? urlDelServidor(fondo.poster) : null;
  return fondo.tipo === 'video'
    ? { imagen: poster, video: urlDelServidor(fondo.url), poster }
    : { imagen: urlDelServidor(fondo.url), video: null, poster };
}
