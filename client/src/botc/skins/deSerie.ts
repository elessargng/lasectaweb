import { useSyncExternalStore } from 'react';
import { API_BOTC, parseApiResponse, urlDelServidor } from '../../utils/api';
import type { CatalogoSkins, DefinicionSkin } from './tipos';

/**
 * La skin de serie (skins/default en el repositorio): lo que se ve y se oye en la sala
 * donde la skin que se ve no cambia nada, y lo de por defecto de lo que elige cada uno
 * en Preferencias (el fondo, la silla y la mano). Llega con el catálogo de skins, que
 * se pide una vez; hasta entonces, vacía.
 */
let serie: DefinicionSkin = {};
const oyentes = new Set<() => void>();
let catalogo: Promise<CatalogoSkins> | null = null;

/** Las imágenes de serie que usan botc.css y las fichas, en variables de <html> (--serie-*). */
function variablesCss(d: DefinicionSkin): [string, string | undefined][] {
  return [
    ['--serie-fondo', d.fondo?.tipo === 'imagen' ? d.fondo.url : d.fondo?.poster],
    ['--serie-ficha-anverso', d.ficha?.anverso],
    ['--serie-ficha-anverso-viajero', d.ficha?.anversoViajero],
    ['--serie-ficha-reverso', d.ficha?.reverso],
    ['--serie-ficha-reverso-muerta', d.ficha?.reversoMuerta],
    ['--serie-sudario', d.ficha?.sudario],
    ['--serie-cuervo', d.plaza?.ciudad?.cuervo],
    ['--serie-golondrina', d.plaza?.ciudad?.golondrina],
  ];
}

function ponerDeSerie(d: DefinicionSkin): void {
  serie = d;
  if (typeof document !== 'undefined') {
    const estilo = document.documentElement.style;
    for (const [variable, ruta] of variablesCss(d)) {
      if (ruta) estilo.setProperty(variable, `url("${urlDelServidor(ruta)}")`);
      else estilo.removeProperty(variable);
    }
  }
  for (const oyente of oyentes) oyente();
}

/** El catálogo de skins (una vez; si falla, se vuelve a pedir la próxima). Trae la de serie. */
export function pedirCatalogo(): Promise<CatalogoSkins> {
  catalogo ??= fetch(`${API_BOTC}/skins`)
    .then((r) => parseApiResponse<CatalogoSkins>(r))
    .then((c) => {
      ponerDeSerie(c.deSerie ?? {});
      return c;
    })
    .catch((e: unknown) => {
      catalogo = null;
      throw e;
    });
  return catalogo;
}

/** La skin de serie, tal como está ahora (vacía si aún no ha llegado). */
export const deSerie = (): DefinicionSkin => serie;

const suscribir = (oyente: () => void) => {
  oyentes.add(oyente);
  return () => oyentes.delete(oyente);
};

/** La skin de serie, para pintar con ella: al llegar, se vuelve a pintar. */
export const useDeSerie = (): DefinicionSkin => useSyncExternalStore(suscribir, deSerie, deSerie);

/** La dirección completa de un archivo de la de serie ('' si no lo hay o aún no ha llegado). */
export const urlDeSerie = (ruta: string | undefined): string => (ruta ? urlDelServidor(ruta) : '');

/** El fondo de la de serie (su imagen o, si es un vídeo, su fotograma fijo). */
export const fondoDeSerie = (): string => urlDeSerie(serie.fondo?.tipo === 'imagen' ? serie.fondo.url : serie.fondo?.poster);

if (typeof window !== 'undefined') void pedirCatalogo().catch(() => {});
