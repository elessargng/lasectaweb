import type { LibraryAccessLevel } from '../../../models/web/biblioteca/library';
import type { PovInputDto } from './PovInputDto';

export interface CreatePovMatchDto {
  sectionId: string;
  title: string;
  description?: string;
  position?: number;
  accessLevel?: LibraryAccessLevel;
  allowedRoles?: string[];
  povs: PovInputDto[];
}
