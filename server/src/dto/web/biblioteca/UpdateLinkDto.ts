import type { LibraryAccessLevel } from '../../../models/web/biblioteca/library';

/** Los cambios de un enlace: lo que no venga se queda como estaba. */
export interface UpdateLinkDto {
  sectionId?: string;
  title?: string;
  url?: string;
  description?: string;
  position?: number;
  accessLevel?: LibraryAccessLevel;
  allowedRoles?: string[];
}
