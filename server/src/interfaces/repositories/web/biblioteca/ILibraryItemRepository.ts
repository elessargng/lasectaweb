import type { LibrarySectionDto } from '../../../../dto/web/biblioteca/LibrarySectionDto';
import type { BaseLibraryItemDto } from '../../../../dto/web/biblioteca/BaseLibraryItemDto';
import type { NuevaSeccionDto } from '../../../../dto/web/biblioteca/NuevaSeccionDto';
import type { UpdateSectionDto } from '../../../../dto/web/biblioteca/UpdateSectionDto';

/** Las secciones (carpetas) de La Biblioteca y los datos comunes de sus elementos. */
export interface ILibraryItemRepository {
  getAllSections(): Promise<LibrarySectionDto[]>;
  getSectionById(id: string): Promise<LibrarySectionDto | undefined>;
  createSection(seccion: NuevaSeccionDto): Promise<LibrarySectionDto>;
  /** Lo que no venga en los cambios se queda como estaba; undefined si la sección no existe. */
  updateSection(id: string, cambios: UpdateSectionDto): Promise<LibrarySectionDto | undefined>;
  deleteSection(id: string): Promise<boolean>;
  /** Cuántos elementos hay en la sección y en todas las que cuelgan de ella. */
  countSubItems(sectionId: string): Promise<number>;
  /** Todos los elementos, solo con sus datos comunes. */
  getAllRawItems(): Promise<BaseLibraryItemDto[]>;
}
