import type { LibraryDocumentDto } from '../../../dto/biblioteca/LibraryDocumentDto';
import type { LibraryDocumentVersionDto } from '../../../dto/biblioteca/LibraryDocumentVersionDto';
import type { NuevoDocumentoDto } from '../../../dto/biblioteca/NuevoDocumentoDto';
import type { UpdateDocumentDto } from '../../../dto/biblioteca/UpdateDocumentDto';
import type { NuevaVersionDto } from '../../../dto/biblioteca/NuevaVersionDto';

/** Los documentos de La Biblioteca y sus versiones (los datos; los archivos, IArchivoBibliotecaRepository). */
export interface ILibraryDocumentRepository {
  getDocumentById(id: string): Promise<LibraryDocumentDto | undefined>;
  createDocument(documento: NuevoDocumentoDto): Promise<LibraryDocumentDto>;
  /** Lo que no venga en los cambios se queda como estaba; undefined si el documento no existe. */
  updateDocument(id: string, cambios: UpdateDocumentDto): Promise<LibraryDocumentDto | undefined>;
  deleteDocument(id: string): Promise<boolean>;
  getAllVersions(): Promise<LibraryDocumentVersionDto[]>;
  getVersionsByDocumentId(documentId: string): Promise<LibraryDocumentVersionDto[]>;
  getVersionById(id: string): Promise<LibraryDocumentVersionDto | undefined>;
  createVersion(version: NuevaVersionDto): Promise<LibraryDocumentVersionDto>;
  deleteVersion(id: string): Promise<boolean>;
}
