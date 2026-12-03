import type { FichaEnviadaDto } from './FichaEnviadaDto';

/**
 * Un grimorio enviado (el último) a un jugador: cuándo, sus fichas (en el orden de
 * la plaza) y los faroles del demonio (ids de personaje, hasta NUM_FAROLES).
 */
export interface GrimorioEnviadoDto {
  hora: number;
  fichas: FichaEnviadaDto[];
  faroles: string[];
}
