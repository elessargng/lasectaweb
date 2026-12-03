import type { LibraryItemType, LibraryAccessLevel } from '../../../models/web/biblioteca/library';

/** Lo común de todo elemento de La Biblioteca (documento, enlace o partida POV). */
export interface BaseLibraryItemDto {
  id: string;
  sectionId: string;
  itemType: LibraryItemType;
  title: string;
  description?: string;
  position: number;
  accessLevel?: LibraryAccessLevel;
  allowedRoles?: string[];
  createdAt: string;
}
