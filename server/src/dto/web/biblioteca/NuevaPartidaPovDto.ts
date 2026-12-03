import type { LibraryAccessLevel } from '../../../models/web/biblioteca/library';
import type { NuevoPovDto } from './NuevoPovDto';

/** Una partida POV por guardar, con sus POV. */
export interface NuevaPartidaPovDto {
  id: string;
  sectionId: string;
  title: string;
  description?: string;
  position: number;
  accessLevel: LibraryAccessLevel;
  allowedRoles: string[];
  povs: NuevoPovDto[];
}
