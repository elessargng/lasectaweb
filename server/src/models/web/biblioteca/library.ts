import type { LibraryDocumentDto } from '../../../dto/web/biblioteca/LibraryDocumentDto';
import type { LibraryLinkDto } from '../../../dto/web/biblioteca/LibraryLinkDto';
import type { LibraryPovMatchDto } from '../../../dto/web/biblioteca/LibraryPovMatchDto';

export type LibraryItemType = 'document' | 'link' | 'pov_match';

export type LibraryAccessLevel = 'all' | 'registered' | 'roles';

export type CharacterType = 'demonio' | 'esbirro' | 'forastero' | 'aldeano' | 'viajero' | 'narrador';

export type InitialAlignment = 'bueno' | 'malo' | 'na';

/** Un elemento de La Biblioteca, de cualquiera de sus tres clases. */
export type LibraryItem = LibraryDocumentDto | LibraryLinkDto | LibraryPovMatchDto;
