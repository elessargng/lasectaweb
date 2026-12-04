import type { BaseLibraryItemDto } from './BaseLibraryItemDto';
import type { LibraryPovDto } from './LibraryPovDto';

export interface LibraryPovMatchDto extends BaseLibraryItemDto {
  itemType: 'pov_match';
  povs: LibraryPovDto[];
}
