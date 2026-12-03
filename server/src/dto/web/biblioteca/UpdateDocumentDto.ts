import type { LibraryAccessLevel } from '../../../models/web/biblioteca/library';

/** Los cambios de un documento: lo que no venga se queda como estaba. */
export interface UpdateDocumentDto {
  sectionId?: string;
  title?: string;
  description?: string;
  position?: number;
  accessLevel?: LibraryAccessLevel;
  allowedRoles?: string[];
}
