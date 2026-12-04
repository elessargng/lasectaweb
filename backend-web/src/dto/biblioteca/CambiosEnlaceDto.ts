import type { UpdateLinkDto } from './UpdateLinkDto';

/** Los cambios de un enlace que se guardan: los que llegan y, si cambia la URL, su tipo. */
export interface CambiosEnlaceDto extends UpdateLinkDto {
  linkType?: 'normal' | 'youtube';
  thumbnailUrl?: string;
}
