import type { PreguntaPartida } from './PreguntaPartida';

/** Cada clase de pregunta, en el orden en que se ofrecen, con cómo se llama. */
export const PREGUNTAS_PARTIDA: { tipo: TipoPreguntaPartida; nombre: string }[] = [
  { tipo: 'es', nombre: 'Si unos jugadores son algo' },
  { tipo: 'enJuego', nombre: 'Si algo está en juego' },
  { tipo: 'eligio', nombre: 'Si alguien eligió a un jugador de noche' },
  { tipo: 'entre', nombre: 'Si algo se sienta entre dos jugadores' },
  { tipo: 'silla', nombre: 'Si algo se sienta en silla par o impar' },
  { tipo: 'inicial', nombre: 'Si el nombre de algo empieza por una letra' },
];

export type TipoPreguntaPartida = PreguntaPartida['tipo'];
