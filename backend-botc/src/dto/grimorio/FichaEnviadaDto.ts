import type { Recordatorio } from '../../models/partida/recordatorio';
import type { Alineamiento } from '../../models/partida/alineamiento';

/**
 * Una ficha del grimorio que el narrador envía al Espía o a la Viuda: lo que se
 * ve de ella (el narrador puede cambiarlo antes de enviarlo).
 */
export interface FichaEnviadaDto {
  jugadorId: string;
  personaje: string | null;
  alineamiento: Alineamiento | null;
  muerto: boolean;
  recordatorios: Recordatorio[];
}
