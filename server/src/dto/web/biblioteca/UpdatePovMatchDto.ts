import type { LibraryAccessLevel } from '../../../models/web/biblioteca/library';
import type { PovInputDto } from './PovInputDto';

/** Los cambios de una partida POV: lo que no venga se queda como estaba (los POV, si vienen, se sustituyen todos). */
export interface UpdatePovMatchDto {
  sectionId?: string;
  title?: string;
  description?: string;
  position?: number;
  accessLevel?: LibraryAccessLevel;
  allowedRoles?: string[];
  povs?: PovInputDto[];
}
