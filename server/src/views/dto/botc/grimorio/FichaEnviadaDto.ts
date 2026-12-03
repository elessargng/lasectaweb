import type { Recordatorio } from '../../../interfaces/botc/Recordatorio';
import type { Alineamiento } from '../../../tipos/botc/Alineamiento';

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
