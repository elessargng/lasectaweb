import type { LibraryAccessLevel } from '../../../models/web/biblioteca/library';

/** Los cambios de una sección: lo que no venga se queda como estaba. */
export interface UpdateSectionDto {
  name?: string;
  parentId?: string | null;
  position?: number;
  icon?: string | null;
  accessLevel?: LibraryAccessLevel;
  allowedRoles?: string[];
}
