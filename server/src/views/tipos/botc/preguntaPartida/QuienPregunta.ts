import type { TipoPreguntable } from './TipoPreguntable';

/** De quién se pregunta: un personaje, un tipo de personaje o un bando. */
export type QuienPregunta =
  | { por: 'personaje'; personaje: string }
  | { por: 'tipo'; tipo: TipoPreguntable }
  | { por: 'alineamiento'; alineamiento: 'bueno' | 'malvado' };
