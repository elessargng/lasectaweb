import type { ILibraryDocumentRepository } from '../../../interfaces/repositories/web/biblioteca/ILibraryDocumentRepository';
import type { IArchivoBibliotecaRepository } from '../../../interfaces/repositories/web/biblioteca/IArchivoBibliotecaRepository';
import type { LibraryDocumentDto } from '../../../dto/web/biblioteca/LibraryDocumentDto';
import type { LibraryDocumentVersionDto } from '../../../dto/web/biblioteca/LibraryDocumentVersionDto';
import type { NuevoDocumentoDto } from '../../../dto/web/biblioteca/NuevoDocumentoDto';
import type { UpdateDocumentDto } from '../../../dto/web/biblioteca/UpdateDocumentDto';
import type { NuevaVersionDto } from '../../../dto/web/biblioteca/NuevaVersionDto';

/** Los documentos de La Biblioteca: sus datos y sus versiones, y los archivos de cada versión. */
export class DocumentoBibliotecaModel {
  constructor(
    private readonly documentos: ILibraryDocumentRepository,
    private readonly archivos: IArchivoBibliotecaRepository,
  ) {}

  /** El documento, con sus versiones. */
  buscar(id: string): Promise<LibraryDocumentDto | undefined> {
    return this.documentos.getDocumentById(id);
  }

  crear(documento: NuevoDocumentoDto): Promise<LibraryDocumentDto> {
    return this.documentos.createDocument(documento);
  }

  /** Lo que no venga en los cambios se queda como estaba; undefined si no existe. */
  modificar(id: string, cambios: UpdateDocumentDto): Promise<LibraryDocumentDto | undefined> {
    return this.documentos.updateDocument(id, cambios);
  }

  /** Lo borra con sus versiones (sus archivos, con borrarArchivo). */
  borrar(id: string): Promise<boolean> {
    return this.documentos.deleteDocument(id);
  }

  /** Las versiones de todos los documentos (para montar el árbol). */
  versiones(): Promise<LibraryDocumentVersionDto[]> {
    return this.documentos.getAllVersions();
  }

  version(id: string): Promise<LibraryDocumentVersionDto | undefined> {
    return this.documentos.getVersionById(id);
  }

  /** Apunta una versión, cuyo archivo ya está guardado. */
  crearVersion(version: NuevaVersionDto): Promise<LibraryDocumentVersionDto> {
    return this.documentos.createVersion(version);
  }

  borrarVersion(id: string): Promise<boolean> {
    return this.documentos.deleteVersion(id);
  }

  /** Dónde está el archivo de una versión, o null si ya no está. */
  rutaDelArchivo(nombre: string): string | null {
    return this.archivos.buscar(nombre);
  }

  borrarArchivo(nombre: string): void {
    this.archivos.borrar(nombre);
  }
}
