import { useEffect, useState } from 'react';
import { urlDelServidor } from '../../utils/api';
import { useDeSerie } from './deSerie';
import { variablesDePaleta } from './paleta';
import { variablesDePiezas } from './variables';
import { atributosDeVentanas, variablesDeVentanas } from './ventanas';
import type { DefinicionSkin, Skin } from './tipos';

/** Los nombres con los que se cargan las fuentes de una skin. */
const FUENTE_TITULOS = 'Skin Titulos';
const FUENTE_ROTULOS = 'Skin Rotulos';
/** Lo que se pone detrás de cada una, por si no carga (las de siempre). */
const RESPALDO_TITULOS = '"Dum1", "Cinzel", serif';
const RESPALDO_ROTULOS = '"Cinzel", "Crimson Text", serif';

/** Las letras que ya tiene la sala: una skin puede usarlas por su nombre (FUENTES_SALA en el servidor). */
export const FUENTES_SALA = [
  { id: 'Dum1', nombre: 'Dumbledor' },
  { id: 'Cinzel', nombre: 'Cinzel' },
  { id: 'Crimson Text', nombre: 'Crimson Text' },
  { id: 'Teutonic No1', nombre: 'Teutonic' },
] as const;

/** Si una fuente de la skin es un archivo subido (si no, es el nombre de una de la sala). */
export const esArchivoFuente = (fuente: string | undefined): fuente is string => !!fuente && fuente.startsWith('/');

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
 * La familia de una fuente de la skin: una de la sala, por su nombre; una subida, con
 * `propia` como nombre, en cuanto carga. Detrás, el respaldo. Sin fuente, null.
 */
function useFamilia(fuente: string | undefined, propia: string, respaldo: string): string | null {
  const cargada = useFuente(propia, esArchivoFuente(fuente) ? fuente : undefined);
  if (esArchivoFuente(fuente)) return cargada ? `"${propia}", ${respaldo}` : null;
  return fuente ? `"${fuente}", ${respaldo}` : null;
}

/** Las variables (nombre → familia) de las fuentes que hay. */
const conFamilia = (pares: [string, string | null][]): [string, string][] => pares.filter((p): p is [string, string] => p[1] !== null);

/**
 * Las variables de las fuentes de una skin (--font-display y --font-ui): las de la
 * sala, por su nombre; las subidas, en cuanto cargan. Para <html> o una vista previa.
 */
export function useFuentesSkin(d: DefinicionSkin | undefined): [string, string][] {
  const display = useFamilia(d?.fuentes?.titulos, FUENTE_TITULOS, RESPALDO_TITULOS);
  const ui = useFamilia(d?.fuentes?.rotulos, FUENTE_ROTULOS, RESPALDO_ROTULOS);
  return conFamilia([['--font-display', display], ['--font-ui', ui]]);
}

/**
 * Las fuentes de las ventanas (reparto y panel lateral): --v-font-titulos y
 * --v-font-texto, con las de la sala detrás. Para <html> o una vista previa.
 */
export function useFuentesVentanas(d: DefinicionSkin | undefined): [string, string][] {
  const titulos = useFamilia(d?.ventanas?.fuentes?.titulos, 'Skin Ventana Titulos', 'var(--font-display)');
  const texto = useFamilia(d?.ventanas?.fuentes?.texto, 'Skin Ventana Texto', 'var(--font-ui)');
  return conFamilia([['--v-font-titulos', titulos], ['--v-font-texto', texto]]);
}

/**
 * Pone en <html> lo que cambia la skin en toda la sala: la paleta (cada color y su
 * triplete, ver paleta.ts), las fuentes de los títulos y de los rótulos, el velo
 * del fondo y las piezas (fichas, marcos de cámara, halo: ver variables.ts). La
 * paleta, las fuentes y el velo, encima de los de la skin de serie (sin skin, los
 * suyos). Al cambiar de skin o salir de la sala, se quita todo. (El fondo lo pone
 * SalaJuego con los demás: ver fondoDeSkin.)
 */
export function useAplicarSkin(skin: Skin | null): void {
  const d = skin?.definicion;
  const serie = useDeSerie();
  const fuentes = useFuentesSkin({ fuentes: { ...serie.fuentes, ...d?.fuentes } });
  const fuentesVentanas = useFuentesVentanas(d);
  const velo = d?.fondo?.velo ?? serie.fondo?.velo;

  const variables: [string, string][] = [
    ...variablesDePaleta({ ...serie.paleta, ...d?.paleta }),
    ...variablesDePiezas(d),
    ...fuentes,
    ...variablesDeVentanas(d),
    ...fuentesVentanas,
    ...(velo !== undefined ? [['--sala-velo', String(velo)] as [string, string]] : []),
  ];
  // Con paleta propia, <html data-skin-paleta>: lo que aún lleva el latón escrito a mano
  // en las piezas compartidas con la web (piezas.css) lo cambia botc.css solo entonces
  const conPaleta = Object.keys(d?.paleta ?? {}).length > 0;
  useEffect(() => {
    document.documentElement.toggleAttribute('data-skin-paleta', conPaleta);
    return () => document.documentElement.removeAttribute('data-skin-paleta');
  }, [conPaleta]);

  // Las partes de las ventanas que cambia la skin (botc.css solo toca esas): data-v-reparto…
  const partes = atributosDeVentanas(d).join(' ');
  useEffect(() => {
    const lista = partes ? partes.split(' ') : [];
    for (const a of lista) document.documentElement.setAttribute(a, '');
    return () => lista.forEach((a) => document.documentElement.removeAttribute(a));
  }, [partes]);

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
