import type { LibraryAccessLevel } from '../../../models/web/biblioteca/library';

/** Una sección por guardar, ya comprobada. */
export interface NuevaSeccionDto {
  id: string;
  name: string;
  parentId: string | null;
  position: number;
  accessLevel: LibraryAccessLevel;
  allowedRoles: string[];
  icon: string | null;
}
