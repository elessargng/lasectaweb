import type { LibraryLinkDto } from '../../../../dto/web/biblioteca/LibraryLinkDto';
import type { NuevoEnlaceDto } from '../../../../dto/web/biblioteca/NuevoEnlaceDto';
import type { CambiosEnlaceDto } from '../../../../dto/web/biblioteca/CambiosEnlaceDto';

/** Los enlaces de La Biblioteca (normales o de YouTube). */
export interface ILibraryLinkRepository {
  getLinkById(id: string): Promise<LibraryLinkDto | undefined>;
  getAllLinks(): Promise<LibraryLinkDto[]>;
  createLink(enlace: NuevoEnlaceDto): Promise<LibraryLinkDto>;
  /** Lo que no venga en los cambios se queda como estaba; undefined si el enlace no existe. */
  updateLink(id: string, cambios: CambiosEnlaceDto): Promise<LibraryLinkDto | undefined>;
  deleteLink(id: string): Promise<boolean>;
}
