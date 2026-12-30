import { randomUUID } from 'crypto';
import { RECORDATORIO_TEXTO, SALA_RECORDATORIO_TEXTO_MAX, type Recordatorio } from './recordatorio';
import { NUM_FAROLES } from './alineamiento';
import type { PersonajeDeGuion } from '../catalogo/PersonajeDeGuion';
import { SALA_ASIENTOS } from '../sala/Sala';
import type { FichaEnviada } from './Entregas';
import { MAX_RECORDATORIOS } from './Grimorio';
import type { BorradorFichaDto } from '../../dto/sala/BorradorFichaDto';

/** Lo que necesita saber de la partida para componer el grimorio. */
export interface EntornoGrimorioEnviado {
  /** Si existe ese asiento. */
  hayAsiento(jugadorId: string): boolean;
  /** Un personaje del guion (o del catálogo). */
  personaje(id: string): PersonajeDeGuion | undefined;
  /** El icono de un recordatorio con texto propio: el suyo, null sin icono, o undefined si no está en el guion. */
  iconoDeRecordatorio(icono: unknown): string | null | undefined;
}

type Fallo = { error: string };
type BorradorRecordatorio = NonNullable<BorradorFichaDto['recordatorios']>[number];

const fallo = (error: string): Fallo => ({ error });

/** Cada uno, limpio; o el primer error. */
function cadaUno<T, R extends object>(lista: readonly T[], limpiar: (t: T) => Fallo | R): Fallo | R[] {
  const limpios: R[] = [];
  for (const t of lista) {
    const limpio = limpiar(t);
    if ('error' in limpio) return limpio as Fallo;
    limpios.push(limpio as R);
  }
  return limpios;
}

/** Un recordatorio con un texto corto (y un icono del guion). */
function recordatorioConTexto(texto: string, icono: unknown, entorno: EntornoGrimorioEnviado): Fallo | Recordatorio {
  if (!texto || [...texto].length > SALA_RECORDATORIO_TEXTO_MAX) return fallo('Hay un recordatorio con un texto no válido.');
  const suIcono = entorno.iconoDeRecordatorio(icono);
  if (suIcono === undefined) return fallo('Hay un recordatorio con un icono que no está en el guion.');
  return { id: randomUUID(), personaje: RECORDATORIO_TEXTO, indice: -1, texto, ...(suIcono ? { icono: suIcono } : {}) };
}

function recordatorioLimpio(r: BorradorRecordatorio, entorno: EntornoGrimorioEnviado): Fallo | Recordatorio {
  if (r.personaje === RECORDATORIO_TEXTO) return recordatorioConTexto(r.texto?.replace(/\s+/g, ' ').trim() ?? '', r.icono, entorno);
  const del = r.personaje ? entorno.personaje(r.personaje) : undefined;
  const indice = r.indice !== undefined && Number.isInteger(r.indice) ? r.indice : -1;
  const original = del?.recordatorios[indice];
  if (!del || original === undefined) return fallo('Hay un recordatorio que no está en el guion.');
  return { id: randomUUID(), personaje: del.id, indice, texto: original };
}

function fichaLimpia(f: BorradorFichaDto, entorno: EntornoGrimorioEnviado): Fallo | FichaEnviada {
  if (!f.jugadorId || !entorno.hayAsiento(f.jugadorId)) return fallo('El grimorio no es válido.');
  const personaje = f.personaje === null ? null : f.personaje && entorno.personaje(f.personaje) ? f.personaje : undefined;
  if (personaje === undefined) return fallo('Hay un personaje que no está en el guion.');
  const alineamiento = f.alineamiento === 'bueno' || f.alineamiento === 'malvado' ? f.alineamiento : null;
  if ((f.recordatorios ?? []).length > MAX_RECORDATORIOS) return fallo('Hay una ficha con demasiados recordatorios.');
  const recordatorios = cadaUno(f.recordatorios ?? [], (r) => recordatorioLimpio(r, entorno));
  if ('error' in recordatorios) return recordatorios;
  return { jugadorId: f.jugadorId, personaje, alineamiento, muerto: f.muerto === true, recordatorios };
}

/**
 * El grimorio que el narrador envía (el Espía, la Viuda), limpio: una copia del de
 * la partida que puede haber cambiado. Cada ficha es de un asiento de la plaza y
 * lleva personajes del guion; sus recordatorios, del guion o con un texto corto
 * (y un icono del guion); los faroles (los que el narrador haya dejado en la
 * copia), del guion. Si algo no cuadra, el error.
 */
export function componerGrimorio(fichas: readonly BorradorFichaDto[], faroles: readonly string[], entorno: EntornoGrimorioEnviado): Fallo | { fichas: FichaEnviada[]; faroles: string[] } {
  if (fichas.length > SALA_ASIENTOS.max) return fallo('El grimorio no es válido.');
  const limpias = cadaUno(fichas, (f) => fichaLimpia(f, entorno));
  if ('error' in limpias) return limpias;
  if (faroles.length > NUM_FAROLES) return fallo('Los faroles no son válidos.');
  if (faroles.some((id) => !entorno.personaje(id))) return fallo('Hay un farol que no está en el guion.');
  return { fichas: limpias, faroles: [...faroles] };
}
