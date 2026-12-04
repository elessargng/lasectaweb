import type { LibraryAccessLevel } from '../../models/biblioteca/library';

export interface CreateSectionDto {
  name: string;
  parentId?: string | null;
  position?: number;
  icon?: string | null;
  accessLevel?: LibraryAccessLevel;
  allowedRoles?: string[];
}
