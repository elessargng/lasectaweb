import type { LibraryAccessLevel } from '../../../models/web/biblioteca/library';

export interface CreateLinkDto {
  sectionId: string;
  title: string;
  url: string;
  description?: string;
  position?: number;
  accessLevel?: LibraryAccessLevel;
  allowedRoles?: string[];
}
