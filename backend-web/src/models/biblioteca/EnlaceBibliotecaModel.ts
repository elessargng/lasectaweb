import type { ILibraryLinkRepository } from '../../interfaces/repositories/biblioteca/ILibraryLinkRepository';
import type { LibraryLinkDto } from '../../dto/biblioteca/LibraryLinkDto';
import type { NuevoEnlaceDto } from '../../dto/biblioteca/NuevoEnlaceDto';
import type { CambiosEnlaceDto } from '../../dto/biblioteca/CambiosEnlaceDto';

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
