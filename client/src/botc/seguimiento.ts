import type { Participante } from './useSala';

/** A quién se sigue a sus conversaciones privadas (su id, o null) y cómo se activa o se quita. */
export interface Seguimiento {
  siguiendo: string | null;
  onAlternar: (seguido: Participante) => void;
}
