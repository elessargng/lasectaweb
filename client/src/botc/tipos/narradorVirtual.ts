import type { TurnoNominacion } from './partida';

/** El narrador virtual de la sala, para todos. */
export interface NarradorVirtual {
  id: IdNarradorVirtual;
  /** Su participante (con `rol: 'narrador'` y `virtual`). */
  participante: string;
  /** Un predeterminado (su id) o el de la sala (GUION_DE_LA_SALA). */
  guion: string;
  jugadores: number;
  etapa: EtapaNarradorVirtual;
  /** Lo último que ha dicho (se oye con la voz y sale escrito junto a su cuadro). */
  frase: string | null;
  /**
   * En una nominación, quién tiene la palabra: el que nomina acusa (y pasa a la
   * «Defensa»), el nominado se defiende (y pasa al «Voto») y se vota. null sin nominación.
   */
  turno: TurnoNominacion | null;
  /** Los jugadores listos para pasar a la noche (quien ya ha nominado lo está siempre). */
  listos: string[];
}

/** Un guion que puede llevar el narrador virtual: uno predeterminado (su id) o el de la sala (GUION_DE_LA_SALA), y con cuántos jugadores se llena su bolsa. */
export interface GuionNarrable {
  id: string;
  nombre: string;
  jugadores: number[];
}

/** Por dónde va la partida del narrador virtual. */
export type EtapaNarradorVirtual =
  | 'esperandoJugadores'
  | 'noche'
  | 'privados'
  | 'puestaEnComun'
  | 'nominaciones'
  | 'violinista'
  | 'revelando';

/** Los narradores virtuales (quiénes son, en botc/narradoresVirtuales.ts). */
export type IdNarradorVirtual = 'tontoYTu' | 'jarvis';
