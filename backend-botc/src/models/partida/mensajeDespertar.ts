import {
  ADJUNTOS_DESPERTAR,
  FICHAS_DESPERTAR,
  TARJETAS_DESPERTAR,
  type AdjuntoDespertar,
  type EnvioDespertar,
  type FichaDespertar,
  type TarjetaDespertar,
} from './despertar';
import type { PersonajeDeGuion } from '../catalogo/PersonajeDeGuion';
import type { BorradorDespertarDto } from '../../dto/sala/BorradorDespertarDto';

/** Largo máximo del texto «Personalizado» al despertar. */
export const SALA_TEXTO_DESPERTAR_MAX = 200;

/** Lo que necesita saber de la partida para componer un mensaje. */
export interface EntornoMensaje {
  /** Si existe ese asiento. */
  hayAsiento(jugadorId: string): boolean;
  /** Un personaje del guion (o del catálogo). */
  personaje(id: string): PersonajeDeGuion | undefined;
}

/**
 * El mensaje de un despertar, limpio: una ficha (o, si lo manda el narrador, una
 * tarjeta) con justo lo que lleva (ver ADJUNTOS_DESPERTAR): al menos un asiento que
 * existe, al menos un personaje del guion, un texto no vacío (recortado). Si no
 * cuadra, el error.
 */
export function componerMensaje(borrador: BorradorDespertarDto, conTarjetas: boolean, entorno: EntornoMensaje): { error: string } | EnvioDespertar {
  const { ficha, tarjeta } = borrador;
  const esFicha = !!ficha && (FICHAS_DESPERTAR as readonly string[]).includes(ficha);
  const esTarjeta = conTarjetas && !!tarjeta && (TARJETAS_DESPERTAR as readonly string[]).includes(tarjeta);
  if (esFicha === esTarjeta) return { error: 'Mensaje desconocido.' };
  const adjunto = ADJUNTOS_DESPERTAR[(esFicha ? ficha : tarjeta) as FichaDespertar | TarjetaDespertar] ?? {};
  const adjuntos = adjuntosLimpios(borrador, adjunto, entorno);
  if ('error' in adjuntos) return adjuntos;
  return { ficha: esFicha ? (ficha as FichaDespertar) : null, tarjeta: esTarjeta ? (tarjeta as TarjetaDespertar) : null, ...adjuntos };
}

/** Los de la lista sin repetir, si el mensaje la lleva; null si la lleva y está vacía o alguno no existe. */
function listaLimpia(lleva: boolean | undefined, ids: readonly string[] | undefined, existe: (id: string) => boolean): string[] | null {
  const lista = lleva ? [...new Set(ids ?? [])] : [];
  return lleva && (!lista.length || lista.some((id) => !existe(id))) ? null : lista;
}

/** Justo lo que lleva el mensaje (ver ADJUNTOS_DESPERTAR), limpio; o el error. */
function adjuntosLimpios(borrador: BorradorDespertarDto, adjunto: AdjuntoDespertar, entorno: EntornoMensaje): { error: string } | Pick<EnvioDespertar, 'jugadores' | 'personajes' | 'texto' | 'alineamiento'> {
  const jugadores = listaLimpia(adjunto.jugadores, borrador.jugadores, (id) => entorno.hayAsiento(id));
  if (!jugadores) return { error: 'Elige al menos un jugador.' };
  const personajes = listaLimpia(adjunto.personajes, borrador.personajes, (id) => !!entorno.personaje(id));
  if (!personajes) return { error: 'Elige al menos un personaje del guion.' };
  const limpio = adjunto.texto && borrador.texto ? borrador.texto.replace(/\s+/g, ' ').trim().slice(0, SALA_TEXTO_DESPERTAR_MAX) : '';
  if (adjunto.texto && !limpio) return { error: 'Escribe el mensaje.' };
  const bando = adjunto.alineamiento && (borrador.alineamiento === 'bueno' || borrador.alineamiento === 'malvado') ? borrador.alineamiento : null;
  return { jugadores, personajes, texto: adjunto.texto ? limpio : null, alineamiento: bando };
}
