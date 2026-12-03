import type { LibraryAccessLevel, LibraryItem } from '../../../models/web/biblioteca/library';
import type { LibraryDocumentDto } from './LibraryDocumentDto';

/** Una sección (carpeta) de La Biblioteca; en el árbol, con sus subsecciones y sus elementos. */
export interface LibrarySectionDto {
  id: string;
  name: string;
  parentId: string | null;
  position: number;
  icon?: string | null;
  accessLevel?: LibraryAccessLevel;
  allowedRoles?: string[];
  createdAt: string;
  subsections?: LibrarySectionDto[];
  items?: LibraryItem[];
  documents?: LibraryDocumentDto[]; // Mantenido para compatibilidad
  hasSubDocuments?: boolean;
}
