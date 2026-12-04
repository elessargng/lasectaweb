import type { CreateSectionDto } from '../../../dto/web/biblioteca/CreateSectionDto';
import type { UpdateSectionDto } from '../../../dto/web/biblioteca/UpdateSectionDto';
import type { CreateDocumentDto } from '../../../dto/web/biblioteca/CreateDocumentDto';
import type { UpdateDocumentDto } from '../../../dto/web/biblioteca/UpdateDocumentDto';
import type { CreateLinkDto } from '../../../dto/web/biblioteca/CreateLinkDto';
import type { UpdateLinkDto } from '../../../dto/web/biblioteca/UpdateLinkDto';
import type { CreatePovMatchDto } from '../../../dto/web/biblioteca/CreatePovMatchDto';
import type { UpdatePovMatchDto } from '../../../dto/web/biblioteca/UpdatePovMatchDto';
import type { NuevaSeccionDto } from '../../../dto/web/biblioteca/NuevaSeccionDto';
import type { NuevoDocumentoDto } from '../../../dto/web/biblioteca/NuevoDocumentoDto';
import type { NuevoEnlaceDto } from '../../../dto/web/biblioteca/NuevoEnlaceDto';
import type { NuevaPartidaPovDto } from '../../../dto/web/biblioteca/NuevaPartidaPovDto';
import type { NuevaVersionDto } from '../../../dto/web/biblioteca/NuevaVersionDto';
import type { CambiosEnlaceDto } from '../../../dto/web/biblioteca/CambiosEnlaceDto';
import type { CambiosPartidaPovDto } from '../../../dto/web/biblioteca/CambiosPartidaPovDto';
import type { LibrarySectionDto } from '../../../dto/web/biblioteca/LibrarySectionDto';
import type { LibraryLinkDto } from '../../../dto/web/biblioteca/LibraryLinkDto';
import type { ArchivoSubidoDto } from '../../../dto/web/biblioteca/ArchivoSubidoDto';
import { type AccessControlled, accesoAlCambiar, accesoNuevo } from './libraryAccess';
import { prepararPovs } from './povs';
import { tipoDeEnlace } from './youtube';

const vacio = (texto: string | undefined): boolean => !texto || texto.trim() === '';

// --- Secciones ---

export function comprobarSeccionNueva(dto: CreateSectionDto): void {
  if (vacio(dto.name)) throw new Error('El nombre de la sección no puede estar vacío.');
}

export function seccionNueva(dto: CreateSectionDto, id: string): NuevaSeccionDto {
  return {
    id,
    name: dto.name.trim(),
    parentId: dto.parentId || null,
    position: dto.position ?? 0,
    ...accesoNuevo(dto),
    icon: dto.icon ? dto.icon.trim() : null
  };
}

export function comprobarCambioDeSeccion(id: string, dto: UpdateSectionDto): void {
  if (dto.parentId === id) throw new Error('Una sección no puede ser su propio padre.');
}

export function cambiosDeSeccion(actual: LibrarySectionDto, dto: UpdateSectionDto): UpdateSectionDto {
  return {
    name: dto.name?.trim(),
    parentId: dto.parentId,
    position: dto.position,
    ...accesoAlCambiar(actual, dto),
    icon: dto.icon === undefined ? undefined : dto.icon ? dto.icon.trim() : null
  };
}

// --- Documentos y sus versiones ---

export function comprobarDocumentoNuevo(dto: CreateDocumentDto, archivo: ArchivoSubidoDto | undefined): void {
  if (vacio(dto.title)) throw new Error('El título del documento es obligatorio.');
  if (!dto.sectionId) throw new Error('Debe especificar una sección para el documento.');
  if (!archivo) throw new Error('Debe subir al menos una versión en archivo para el documento.');
  if (vacio(dto.label)) throw new Error('Debe especificar una etiqueta para la versión del documento (ej: PDF).');
}

export function documentoNuevo(dto: CreateDocumentDto, id: string): NuevoDocumentoDto {
  return {
    id,
    sectionId: dto.sectionId,
    title: dto.title.trim(),
    description: dto.description,
    position: dto.position ?? 0,
    ...accesoNuevo(dto)
  };
}

export function cambiosDeDocumento(actual: AccessControlled, dto: UpdateDocumentDto): UpdateDocumentDto {
  return {
    sectionId: dto.sectionId,
    title: dto.title?.trim(),
    description: dto.description,
    position: dto.position,
    ...accesoAlCambiar(actual, dto)
  };
}

export function comprobarVersionNueva(label: string, archivo: ArchivoSubidoDto | undefined): void {
  if (!archivo) throw new Error('Debe adjuntar un archivo para la nueva versión.');
  if (vacio(label)) throw new Error('Debe especificar una etiqueta para la versión.');
}

export function versionNueva(documentId: string, id: string, label: string, archivo: ArchivoSubidoDto): NuevaVersionDto {
  return {
    id,
    documentId,
    label: label.trim(),
    filename: archivo.filename,
    originalFilename: archivo.originalname,
    mimeType: archivo.mimetype,
    fileSize: archivo.size
  };
}

// --- Enlaces ---

export function comprobarEnlaceNuevo(dto: CreateLinkDto): void {
  if (vacio(dto.title)) throw new Error('El título del enlace es obligatorio.');
  if (vacio(dto.url)) throw new Error('La dirección URL del enlace es obligatoria.');
  if (!dto.sectionId) throw new Error('Debe especificar una sección para el enlace.');
}

export function enlaceNuevo(dto: CreateLinkDto, id: string): NuevoEnlaceDto {
  const url = dto.url.trim();
  return {
    id,
    sectionId: dto.sectionId,
    title: dto.title.trim(),
    url,
    ...tipoDeEnlace(url),
    description: dto.description,
    position: dto.position ?? 0,
    ...accesoNuevo(dto)
  };
}

/** Los cambios de un enlace; si cambia la URL, cambia con ella su tipo (y su miniatura). */
export function cambiosDeEnlace(actual: LibraryLinkDto, dto: UpdateLinkDto): CambiosEnlaceDto {
  const cambios: CambiosEnlaceDto = {
    sectionId: dto.sectionId,
    title: dto.title?.trim(),
    url: dto.url !== undefined ? dto.url.trim() : actual.url,
    linkType: actual.linkType,
    thumbnailUrl: actual.thumbnailUrl,
    description: dto.description,
    position: dto.position,
    ...accesoAlCambiar(actual, dto)
  };
  if (dto.url !== undefined) {
    Object.assign(cambios, { thumbnailUrl: undefined }, tipoDeEnlace(cambios.url!));
  }
  return cambios;
}

// --- Partidas POV ---

export function comprobarPartidaNueva(dto: CreatePovMatchDto): void {
  if (vacio(dto.title)) throw new Error('El título de la partida POV es obligatorio.');
  if (!dto.sectionId) throw new Error('Debe especificar una sección para la partida POV.');
}

export function partidaNueva(dto: CreatePovMatchDto, id: string, nuevoId: () => string): NuevaPartidaPovDto {
  return {
    id,
    sectionId: dto.sectionId,
    title: dto.title.trim(),
    description: dto.description,
    position: dto.position ?? 0,
    ...accesoNuevo(dto),
    povs: prepararPovs(dto.povs || [], nuevoId)
  };
}

export function cambiosDePartida(actual: AccessControlled, dto: UpdatePovMatchDto, nuevoId: () => string): CambiosPartidaPovDto {
  return {
    sectionId: dto.sectionId,
    title: dto.title?.trim(),
    description: dto.description,
    position: dto.position,
    ...accesoAlCambiar(actual, dto),
    povs: dto.povs !== undefined ? prepararPovs(dto.povs, nuevoId) : undefined
  };
}
