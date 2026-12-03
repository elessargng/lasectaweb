import type { LibrarySectionDto } from '../../../dto/web/biblioteca/LibrarySectionDto';
import type { BaseLibraryItemDto } from '../../../dto/web/biblioteca/BaseLibraryItemDto';
import type { LibraryLinkDto } from '../../../dto/web/biblioteca/LibraryLinkDto';
import type { LibraryPovMatchDto } from '../../../dto/web/biblioteca/LibraryPovMatchDto';
import type { LibraryDocumentDto } from '../../../dto/web/biblioteca/LibraryDocumentDto';
import type { LibraryDocumentVersionDto } from '../../../dto/web/biblioteca/LibraryDocumentVersionDto';
import type { LibraryItem } from './library';
import { type AccessContext, canAccess, seccionesVisibles } from './libraryAccess';
import { tipoDeEnlace } from './youtube';

/** Todo lo guardado en La Biblioteca, tal como sale de la base de datos. */
export interface ContenidoBiblioteca {
  secciones: LibrarySectionDto[];
  elementos: BaseLibraryItemDto[];
  enlaces: LibraryLinkDto[];
  partidas: LibraryPovMatchDto[];
  versiones: LibraryDocumentVersionDto[];
}

type SeccionDelArbol = LibrarySectionDto & { hasSubDocuments: boolean };

/**
 * El árbol de La Biblioteca que ve quien tiene ese contexto: las secciones visibles
 * (en cascada: si no ves la carpeta, no ves nada debajo), cada una con sus elementos
 * visibles y sus subsecciones, y si debajo hay algún elemento.
 */
export function montarArbol(contenido: ContenidoBiblioteca, ctx: AccessContext): LibrarySectionDto[] {
  const { secciones, elementos, enlaces, partidas, versiones } = contenido;
  const linkMap = new Map(enlaces.map((link) => [link.id, link]));
  const povMatchMap = new Map(partidas.map((match) => [match.id, match]));

  // Filtrar secciones (carpetas) en cascada: si no ves la carpeta, no ves nada debajo
  const visibleSectionIds = seccionesVisibles(secciones, ctx);
  const rawSections = secciones.filter(s => visibleSectionIds.has(s.id));

  // Filtrar items según control de acceso del usuario y de su carpeta contenedora
  const allowedRawItems = elementos.filter(
    item => visibleSectionIds.has(item.sectionId) && canAccess(item, ctx)
  );

  // Construir objetos polimórficos LibraryItem (documento, enlace o partida POV)
  const polymorphicItems: LibraryItem[] = [];
  for (const raw of allowedRawItems) {
    if (raw.itemType === 'link') {
      const fullLink = linkMap.get(raw.id);
      if (fullLink) {
        polymorphicItems.push(fullLink);
      } else {
        // Si no estuviera en library_links, construir por defecto
        const ytInfo = tipoDeEnlace((raw as any).url || '');
        polymorphicItems.push({
          ...raw,
          itemType: 'link',
          url: (raw as any).url || '',
          linkType: ytInfo.linkType,
          thumbnailUrl: ytInfo.thumbnailUrl
        });
      }
    } else if (raw.itemType === 'pov_match') {
      const fullMatch = povMatchMap.get(raw.id);
      if (fullMatch) {
        polymorphicItems.push(fullMatch);
      } else {
        polymorphicItems.push({
          ...raw,
          itemType: 'pov_match',
          povs: []
        });
      }
    } else {
      // Documento con archivo físico
      const docVersions = versiones.filter(v => v.documentId === raw.id);
      polymorphicItems.push({
        ...raw,
        itemType: 'document',
        versions: docVersions
      });
    }
  }

  // Agrupar items por sección
  const itemsBySection = new Map<string, LibraryItem[]>();
  for (const item of polymorphicItems) {
    if (!itemsBySection.has(item.sectionId)) {
      itemsBySection.set(item.sectionId, []);
    }
    itemsBySection.get(item.sectionId)!.push(item);
  }

  // Mapa de secciones enriquecidas
  const sectionMap = new Map<string, SeccionDelArbol>();
  for (const sec of rawSections) {
    const itemsInSec = itemsBySection.get(sec.id) || [];
    const docsInSec = itemsInSec.filter((i): i is LibraryDocumentDto => i.itemType === 'document');

    sectionMap.set(sec.id, {
      ...sec,
      items: itemsInSec,
      documents: docsInSec, // Para compatibilidad
      subsections: [],
      hasSubDocuments: false
    });
  }

  // Armar árbol jerárquico
  const rootSections: SeccionDelArbol[] = [];
  for (const sec of sectionMap.values()) {
    if (sec.parentId && sectionMap.has(sec.parentId)) {
      const parent = sectionMap.get(sec.parentId)!;
      parent.subsections!.push(sec);
    } else {
      rootSections.push(sec);
    }
  }

  // Determinar si una sección contiene items
  const checkHasSubDocs = (sec: SeccionDelArbol): boolean => {
    let hasItems = (sec.items && sec.items.length > 0) || false;
    if (sec.subsections) {
      for (const sub of sec.subsections as SeccionDelArbol[]) {
        if (checkHasSubDocs(sub)) {
          hasItems = true;
        }
      }
    }
    sec.hasSubDocuments = hasItems;
    return hasItems;
  };

  for (const root of rootSections) {
    checkHasSubDocs(root);
  }

  return rootSections;
}
