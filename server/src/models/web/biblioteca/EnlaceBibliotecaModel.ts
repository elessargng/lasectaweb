import type { ILibraryLinkRepository } from '../../../interfaces/repositories/web/biblioteca/ILibraryLinkRepository';
import type { LibraryLinkDto } from '../../../dto/web/biblioteca/LibraryLinkDto';
import type { NuevoEnlaceDto } from '../../../dto/web/biblioteca/NuevoEnlaceDto';
import type { CambiosEnlaceDto } from '../../../dto/web/biblioteca/CambiosEnlaceDto';

/** Los enlaces de La Biblioteca (normales o de YouTube: lo dice tipoDeEnlace). */
export class EnlaceBibliotecaModel {
  constructor(private readonly enlaces: ILibraryLinkRepository) {}

  buscar(id: string): Promise<LibraryLinkDto | undefined> {
    return this.enlaces.getLinkById(id);
  }

  todos(): Promise<LibraryLinkDto[]> {
    return this.enlaces.getAllLinks();
  }

  crear(enlace: NuevoEnlaceDto): Promise<LibraryLinkDto> {
    return this.enlaces.createLink(enlace);
  }

  /** Lo que no venga en los cambios se queda como estaba; undefined si no existe. */
  modificar(id: string, cambios: CambiosEnlaceDto): Promise<LibraryLinkDto | undefined> {
    return this.enlaces.updateLink(id, cambios);
  }

  borrar(id: string): Promise<boolean> {
    return this.enlaces.deleteLink(id);
  }
}
