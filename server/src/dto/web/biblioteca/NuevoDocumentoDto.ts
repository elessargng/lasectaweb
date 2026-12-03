import type { LibraryAccessLevel } from '../../../models/web/biblioteca/library';

/** Un documento por guardar, ya comprobado (sus versiones, aparte: NuevaVersionDto). */
export interface NuevoDocumentoDto {
  id: string;
  sectionId: string;
  title: string;
  description?: string;
  position: number;
  accessLevel: LibraryAccessLevel;
  allowedRoles: string[];
}
