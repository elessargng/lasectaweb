import type { BaseLibraryItemDto } from './BaseLibraryItemDto';
import type { LibraryDocumentVersionDto } from './LibraryDocumentVersionDto';

export interface LibraryDocumentDto extends BaseLibraryItemDto {
  itemType: 'document';
  versions: LibraryDocumentVersionDto[];
}
