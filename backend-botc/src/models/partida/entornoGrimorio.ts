import type { PersonajeDeGuion } from '../catalogo/PersonajeDeGuion';
import type { AsientoDiario, HechoDiario } from './diario';
import type { Jugador } from './Jugador';
import { RECORDATORIO_TEXTO, type Recordatorio } from './recordatorio';

/** Los tipos de personaje que pueden ir en la ficha de un jugador (no los legendarios ni los lóricos). */
export const TIPOS_EN_FICHA: readonly string[] = ['townsfolk', 'outsider', 'minion', 'demon', 'traveller'];
/** Recordatorios como mucho en una ficha (de sobra para una partida). */
export const MAX_RECORDATORIOS = 20;

/** El asiento del que se habla ya no está en la plaza. */
export const SIN_ASIENTO = 'Ese asiento ya no existe.';

/**
 * Un recordatorio «Is The …» (el del Borracho, el Alquimista, el Filósofo, la
 * Marioneta o el Aprendiz): dice quién es de verdad el de esa ficha, aunque
 * lleve otro personaje (el que cree ser, o la habilidad que tiene).
 */
export const esRecordatorioDeIdentidad = (texto: string) => /^is the\b/i.test(texto.trim());
/** Lo mismo con un recordatorio puesto: uno con texto propio nunca lo es (lo escribe el narrador). */
export const esIdentidad = (r: Recordatorio) => r.personaje !== RECORDATORIO_TEXTO && esRecordatorioDeIdentidad(r.texto);

/**
 * Quién es de verdad el de una ficha: el personaje de su recordatorio «Is The …»
 * (el último, si hay varios) o, sin él, el de su ficha. Es lo que cuenta para el
 * reparto; la ficha, para su habilidad (el orden de noche).
 */
export function identidadDe(ficha: Pick<Jugador, 'personaje' | 'recordatorios'>): string | null {
  const r = [...ficha.recordatorios].reverse().find(esIdentidad);
  return r?.personaje ?? ficha.personaje;
}

/** Lo que el grimorio necesita saber de la sala y de la partida. */
export interface EntornoGrimorio {
  /** Los jugadores de la plaza, en orden. */
  jugadores(): Jugador[];
  /** Un personaje del guion (o del catálogo). */
  personaje(id: string): PersonajeDeGuion | undefined;
  /** Es de noche: las muertes quedan pendientes. */
  noche(): boolean;
  /** Para el diario de la partida. */
  anotar(hecho: HechoDiario): void;
  asientoDiario(jugadorId: string): AsientoDiario;
}

/** Un jugador de la plaza, o null si ya no está. */
export const jugadorDe = (entorno: EntornoGrimorio, jugadorId: string): Jugador | null =>
  entorno.jugadores().find((j) => j.id === jugadorId) ?? null;
