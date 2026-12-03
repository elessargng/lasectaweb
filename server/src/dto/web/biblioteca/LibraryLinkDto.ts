import type { BaseLibraryItemDto } from './BaseLibraryItemDto';

export interface LibraryLinkDto extends BaseLibraryItemDto {
  itemType: 'link';
  url: string;
  linkType: 'normal' | 'youtube';
  thumbnailUrl?: string;
}
