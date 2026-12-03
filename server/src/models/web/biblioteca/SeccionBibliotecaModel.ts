import type { ILibraryItemRepository } from '../../../interfaces/repositories/web/biblioteca/ILibraryItemRepository';
import type { LibrarySectionDto } from '../../../dto/web/biblioteca/LibrarySectionDto';
import type { BaseLibraryItemDto } from '../../../dto/web/biblioteca/BaseLibraryItemDto';
import type { NuevaSeccionDto } from '../../../dto/web/biblioteca/NuevaSeccionDto';
import type { UpdateSectionDto } from '../../../dto/web/biblioteca/UpdateSectionDto';

/** Las secciones (carpetas) de La Biblioteca, y los datos comunes de todos sus elementos. */
export class SeccionBibliotecaModel {
  constructor(private readonly secciones: ILibraryItemRepository) {}

  todas(): Promise<LibrarySectionDto[]> {
    return this.secciones.getAllSections();
  }

  buscar(id: string): Promise<LibrarySectionDto | undefined> {
    return this.secciones.getSectionById(id);
  }

  crear(seccion: NuevaSeccionDto): Promise<LibrarySectionDto> {
    return this.secciones.createSection(seccion);
  }

  /** Lo que no venga en los cambios se queda como estaba; undefined si no existe. */
  modificar(id: string, cambios: UpdateSectionDto): Promise<LibrarySectionDto | undefined> {
    return this.secciones.updateSection(id, cambios);
  }

  borrar(id: string): Promise<boolean> {
    return this.secciones.deleteSection(id);
  }

  /** Cuántos elementos hay en la sección y en todas las que cuelgan de ella. */
  elementosDebajo(id: string): Promise<number> {
    return this.secciones.countSubItems(id);
  }

  /** Todos los elementos, solo con sus datos comunes (para montar el árbol). */
  elementos(): Promise<BaseLibraryItemDto[]> {
    return this.secciones.getAllRawItems();
  }
}
