import type { EtapaNarradorVirtual } from '../../tipos/botc/narradorVirtual/EtapaNarradorVirtual';
import type { IdNarradorVirtual } from '../../tipos/botc/narradorVirtual/IdNarradorVirtual';
import type { TurnoNominacion } from '../../tipos/botc/TurnoNominacion';

/** Cuántos jugadores puede tener una partida con narrador virtual. */
export const JUGADORES_NARRADOR_VIRTUAL = { min: 5, max: 15 } as const;

/** El narrador virtual de la sala, para todos. */
export interface NarradorVirtualDto {
  id: IdNarradorVirtual;
  /** Su participante (con `rol: 'narrador'` y `virtual`). */
  participante: string;
  /** Quien lo añadió: el único que puede quitarlo. */
  creador: string;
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
