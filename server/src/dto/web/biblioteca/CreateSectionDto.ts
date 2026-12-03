import type { LibraryAccessLevel } from '../../../models/web/biblioteca/library';

export interface CreateSectionDto {
  name: string;
  parentId?: string | null;
  position?: number;
  icon?: string | null;
  accessLevel?: LibraryAccessLevel;
  allowedRoles?: string[];
}
