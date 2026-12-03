import type { LibraryAccessLevel } from '../../../models/web/biblioteca/library';

/** Un enlace por guardar, ya comprobado y con su tipo (normal o YouTube). */
export interface NuevoEnlaceDto {
  id: string;
  sectionId: string;
  title: string;
  url: string;
  linkType: 'normal' | 'youtube';
  thumbnailUrl?: string;
  description?: string;
  position: number;
  accessLevel: LibraryAccessLevel;
  allowedRoles: string[];
}
