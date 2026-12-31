import type { PersonajeDeGuion } from '../catalogo/PersonajeDeGuion';
import type { Azar } from './azar';
import type { Jugador } from './Jugador';
import type { Distribucion } from './tiposPartida';

/** Los que van en la bolsa para repartir (también viajeros, de cualquier guion: no cuentan para el reparto por tipos). */
export const TIPOS_EN_BOLSA: readonly string[] = ['townsfolk', 'outsider', 'minion', 'demon', 'traveller'];
/** Los tipos que cuentan para el reparto (sin viajeros). */
export const TIPOS_REPARTO = ['townsfolk', 'outsider', 'minion', 'demon'] as const;
/** Fichas de un mismo personaje como mucho en la bolsa (con el Pope, o si es repetible). */
export const MAX_REPETIDOS = 5;
export const ERROR_REPETIDOS = 'Solo con el Pope puede haber aldeanos o forasteros repetidos.';

/**
 * Lo que un personaje cambia de la bolsa: datos, no código. Cada personaje que la
 * cambia lo declara en su archivo de models/personajes (ver PODERES_BOLSA).
 */
export interface PoderBolsa {
  /**
   * Forasteros de más o de menos (los aldeanos compensan). Con una sola opción se
   * aplica sola; con varias, elige el narrador. 'libre': cualquier número.
   */
  forasteros?: number[] | 'libre';
  /** 'ninguno': en la bolsa no va ningún esbirro y sus huecos son del bien (aldeanos o forasteros). */
  esbirros?: 'ninguno';
  /** No va en la bolsa: si sale, en su lugar va un aldeano y el narrador pone a mano su ficha. */
  noVa?: true;
  /** Lo que cambia en una partida teensy (5 o 6 jugadores). */
  teensy?: Omit<PoderBolsa, 'teensy'>;
}

/** El poder sobre la bolsa de un personaje, si lo tiene. */
export type PoderDe = (personajeId: string) => PoderBolsa | undefined;

/** Las partidas de 5 o 6 jugadores. */
export const esTeensy = (jugadores: number) => jugadores === 5 || jugadores === 6;

/**
 * La firma de un reparto: cuántos jugadores y cuántos de cada tipo («7:5/0/1/1»).
 * Es lo que se guarda al darlo por bueno a mano: si cambia, vuelve a avisar.
 */
export const firmaDelReparto = (cuentas: Record<string, number>, jugadores: number) =>
  `${jugadores}:${TIPOS_REPARTO.map((t) => cuentas[t] ?? 0).join('/')}`;

/** Lo que hace falta de cada personaje para sortearlo. */
export interface PersonajeParaBolsa {
  id: string;
  tipo: string;
}

/** La bolsa sorteada: lo que va, lo que ha salido y no va (con el tipo que falta: el suyo) y los tipos de los que no hay bastantes. */
export interface BolsaAlAzar<P extends PersonajeParaBolsa = PersonajeParaBolsa> {
  personajes: string[];
  fuera: { personaje: P; falta: string }[];
  escasos: string[];
}

/**
 * Lo que se sabe del reparto, para pintarlo (solo el narrador): con la bolsa (el
 * diálogo de la bolsa) y con lo que se cuenta en el recuadro del reparto.
 */
export interface EstadoReparto {
  /** Con lo que hay en la bolsa: lo que toca de cada tipo y lo que no cuadra. */
  bolsa: { ajustado: Distribucion; problemas: string[] };
  /** Lo que hay en juego (si ya hay personajes en la plaza, por quien es cada uno de verdad) o, si no, la bolsa. */
  cuenta: {
    donde: 'bolsa' | 'juego';
    /** Cuántos hay de cada tipo (townsfolk, outsider, minion, demon, traveller). */
    cuentas: Record<string, number>;
    ajustado: Distribucion;
    /** Lo que no cuadra, solo con el reparto completo (vacío mientras faltan). */
    problemas: string[];
    firma: string;
    /** Hay que avisar: en la preparación, no cuadra y no se ha dado por bueno. */
    aviso: boolean;
  };
}

/** Lo que la bolsa necesita saber de la partida. */
export interface EntornoBolsa {
  /** Los jugadores de la plaza, en orden. */
  plaza(): readonly Jugador[];
  esViajero(personajeId: string): boolean;
  /** Un personaje del guion (o del catálogo). */
  personaje(id: string): PersonajeDeGuion | undefined;
  /** Los personajes del guion (sin viajeros ni NPCs). */
  personajes(): readonly PersonajeDeGuion[];
  /** Los NPCs en juego (el Centinela cambia la bolsa). */
  npcs(): readonly string[];
  /** Lo que cambia cada personaje de la bolsa (ver PoderBolsa). */
  poderDe: PoderDe;
  /** El Pope está en juego: los aldeanos y forasteros pueden ir repetidos en la bolsa. */
  popeEnJuego(): boolean;
  /** Lo que hacen las reglas con el reparto (el Revolutionary: ver personajes/revolucionario.ts). */
  reglas(jugadores: Jugador[], personajes: string[]): string[];
  /** Pone en la ficha del asiento el personaje que le ha tocado (ver Grimorio.repartir). */
  darPersonaje(jugadorId: string, personaje: string | null): void;
  /** El azar con el que se reparte y se llena al azar. */
  azar: Azar;
}

/** Cuántos de cada tipo, con los esbirros ya pasados al bien si alguno lo pide. */
export interface Cuentas {
  aldeanos: number;
  forasteros: number;
  esbirros: number;
  demonios: number;
}

/** Cuántos de esos tipos cuentan para el reparto (sin viajeros). */
export const repartidos = (cuentas: Record<string, number>): number => TIPOS_REPARTO.reduce((n, tipo) => n + (cuentas[tipo] ?? 0), 0);

/** La bolsa en un momento (ver Bolsa.instantanea). */
export interface InstantaneaBolsa {
  personajes: string[];
  setupAceptado: string | null;
}
