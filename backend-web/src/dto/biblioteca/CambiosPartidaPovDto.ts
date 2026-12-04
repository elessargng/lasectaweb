import type { UpdatePovMatchDto } from './UpdatePovMatchDto';
import type { NuevoPovDto } from './NuevoPovDto';

/** Los cambios de una partida POV que se guardan: los POV, si vienen, ya preparados. */
export interface CambiosPartidaPovDto extends Omit<UpdatePovMatchDto, 'povs'> {
  povs?: NuevoPovDto[];
}
