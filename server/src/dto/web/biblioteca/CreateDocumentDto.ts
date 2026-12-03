import type { LibraryAccessLevel } from '../../../models/web/biblioteca/library';

export interface CreateDocumentDto {
  sectionId: string;
  title: string;
  description?: string;
  position?: number;
  label: string;
  accessLevel?: LibraryAccessLevel;
  allowedRoles?: string[];
}
