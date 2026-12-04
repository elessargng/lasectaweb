import crypto from 'crypto';
import { UserRepository } from '../../../repositories/sqlite/web/usuarios/UserRepository';
import { LibraryItemRepository } from '../../../repositories/sqlite/web/biblioteca/LibraryItemRepository';
import { LibraryDocumentRepository } from '../../../repositories/sqlite/web/biblioteca/LibraryDocumentRepository';
import { LibraryLinkRepository } from '../../../repositories/sqlite/web/biblioteca/LibraryLinkRepository';
import { LibraryPovMatchRepository } from '../../../repositories/sqlite/web/biblioteca/LibraryPovMatchRepository';
import { ArchivoBibliotecaDiscoRepository } from '../../../repositories/disco/web/biblioteca/ArchivoBibliotecaRepository';
import type { IUserRepository } from '../../../interfaces/repositories/web/usuarios/IUserRepository';
import type { ILibraryItemRepository } from '../../../interfaces/repositories/web/biblioteca/ILibraryItemRepository';
import type { ILibraryDocumentRepository } from '../../../interfaces/repositories/web/biblioteca/ILibraryDocumentRepository';
import type { ILibraryLinkRepository } from '../../../interfaces/repositories/web/biblioteca/ILibraryLinkRepository';
import type { ILibraryPovMatchRepository } from '../../../interfaces/repositories/web/biblioteca/ILibraryPovMatchRepository';
import type { IArchivoBibliotecaRepository } from '../../../interfaces/repositories/web/biblioteca/IArchivoBibliotecaRepository';
import type { LibrarySectionDto } from '../../../dto/web/biblioteca/LibrarySectionDto';
import type { LibraryDocumentDto } from '../../../dto/web/biblioteca/LibraryDocumentDto';
import type { LibraryLinkDto } from '../../../dto/web/biblioteca/LibraryLinkDto';
import type { LibraryPovMatchDto } from '../../../dto/web/biblioteca/LibraryPovMatchDto';
import type { LibraryDocumentVersionDto } from '../../../dto/web/biblioteca/LibraryDocumentVersionDto';
import type { CreateSectionDto } from '../../../dto/web/biblioteca/CreateSectionDto';
import type { UpdateSectionDto } from '../../../dto/web/biblioteca/UpdateSectionDto';
import type { CreateDocumentDto } from '../../../dto/web/biblioteca/CreateDocumentDto';
import type { UpdateDocumentDto } from '../../../dto/web/biblioteca/UpdateDocumentDto';
import type { CreateLinkDto } from '../../../dto/web/biblioteca/CreateLinkDto';
import type { UpdateLinkDto } from '../../../dto/web/biblioteca/UpdateLinkDto';
import type { CreatePovMatchDto } from '../../../dto/web/biblioteca/CreatePovMatchDto';
import type { UpdatePovMatchDto } from '../../../dto/web/biblioteca/UpdatePovMatchDto';
import type { ArchivoSubidoDto } from '../../../dto/web/biblioteca/ArchivoSubidoDto';
import { type AccessContext, contextoDeAcceso, motivoSinAcceso } from '../../../models/web/biblioteca/libraryAccess';
import {
  cambiosDeDocumento,
  cambiosDeEnlace,
  cambiosDePartida,
  cambiosDeSeccion,
  comprobarCambioDeSeccion,
  comprobarDocumentoNuevo,
  comprobarEnlaceNuevo,
  comprobarPartidaNueva,
  comprobarSeccionNueva,
  comprobarVersionNueva,
  documentoNuevo,
  enlaceNuevo,
  partidaNueva,
  seccionNueva,
  versionNueva
} from '../../../models/web/biblioteca/gestion';
import { montarArbol } from '../../../models/web/biblioteca/arbol';
import { SeccionBibliotecaModel } from '../../../models/web/biblioteca/SeccionBibliotecaModel';
import { DocumentoBibliotecaModel } from '../../../models/web/biblioteca/DocumentoBibliotecaModel';
import { EnlaceBibliotecaModel } from '../../../models/web/biblioteca/EnlaceBibliotecaModel';
import { PartidaPovModel } from '../../../models/web/biblioteca/PartidaPovModel';
import { UserModel } from '../../../models/web/usuarios/UserModel';
import { esAdmin } from '../../../models/web/usuarios/roles';

export class LibraryService {
  private readonly secciones: SeccionBibliotecaModel;
  private readonly documentos: DocumentoBibliotecaModel;
  private readonly enlaces: EnlaceBibliotecaModel;
  private readonly partidas: PartidaPovModel;
  private readonly usuarios: UserModel;

  constructor(
    secciones: ILibraryItemRepository = new LibraryItemRepository(),
    documentos: ILibraryDocumentRepository = new LibraryDocumentRepository(),
    enlaces: ILibraryLinkRepository = new LibraryLinkRepository(),
    partidas: ILibraryPovMatchRepository = new LibraryPovMatchRepository(),
    usuarios: IUserRepository = new UserRepository(),
    archivos: IArchivoBibliotecaRepository = new ArchivoBibliotecaDiscoRepository()
  ) {
    this.secciones = new SeccionBibliotecaModel(secciones);
    this.documentos = new DocumentoBibliotecaModel(documentos, archivos);
    this.enlaces = new EnlaceBibliotecaModel(enlaces);
    this.partidas = new PartidaPovModel(partidas);
    this.usuarios = new UserModel(usuarios);
  }

  private async verifyAdmin(userId: string): Promise<void> {
    const user = await this.usuarios.buscar(userId);
    if (!esAdmin(user)) {
      throw new Error('No tienes permisos de Administrador para realizar esta acción.');
    }
  }

  private async buildAccessContext(userId?: string): Promise<AccessContext> {
    const user = userId ? await this.usuarios.buscar(userId) : undefined;
    return contextoDeAcceso(user ? user.roles || [] : undefined);
  }

  /** Que la sección exista (para colgar algo de ella). */
  private async exigirSeccion(sectionId: string): Promise<void> {
    if (!(await this.secciones.buscar(sectionId))) {
      throw new Error('La sección especificada no existe.');
    }
  }

  /** Que quien lo pide pueda abrir ese elemento: él y, en cascada, su carpeta. */
  private async exigirAcceso(
    elemento: LibraryDocumentDto | LibraryPovMatchDto,
    userId: string | undefined,
    que: 'documento' | 'partida'
  ): Promise<void> {
    const ctx = await this.buildAccessContext(userId);
    const motivo = motivoSinAcceso(elemento, await this.secciones.todas(), ctx, que);
    if (motivo) throw new Error(motivo);
  }

  public async getTree(userId?: string): Promise<LibrarySectionDto[]> {
    const ctx = await this.buildAccessContext(userId);
    return montarArbol(
      {
        secciones: await this.secciones.todas(),
        elementos: await this.secciones.elementos(),
        enlaces: await this.enlaces.todos(),
        partidas: await this.partidas.todas(),
        versiones: await this.documentos.versiones(),
      },
      ctx
    );
  }

  // --- GESTIÓN DE SECCIONES ---
  public async createSection(userId: string, dto: CreateSectionDto): Promise<LibrarySectionDto> {
    await this.verifyAdmin(userId);
    comprobarSeccionNueva(dto);
    if (dto.parentId && !(await this.secciones.buscar(dto.parentId))) {
      throw new Error('La sección padre especificada no existe.');
    }
    return this.secciones.crear(seccionNueva(dto, crypto.randomUUID()));
  }


  public async updateSection(userId: string, id: string, dto: UpdateSectionDto): Promise<LibrarySectionDto> {
    await this.verifyAdmin(userId);

    const section = await this.secciones.buscar(id);
    if (!section) {
      throw new Error('La sección especificada no existe.');
    }
    comprobarCambioDeSeccion(id, dto);

    const updated = await this.secciones.modificar(id, cambiosDeSeccion(section, dto));
    if (!updated) {
      throw new Error('No se pudo actualizar la sección.');
    }
    return updated;
  }


  public async deleteSection(userId: string, id: string): Promise<boolean> {
    await this.verifyAdmin(userId);

    const section = await this.secciones.buscar(id);
    if (!section) {
      throw new Error('La sección especificada no existe.');
    }

    if ((await this.secciones.elementosDebajo(id)) > 0) {
      throw new Error('No se puede borrar una sección o subtítulo que contenga elementos bajo ella.');
    }

    return this.secciones.borrar(id);
  }

  // --- GESTIÓN DE DOCUMENTOS (ARCHIVOS) ---
  public async createDocument(
    userId: string,
    dto: CreateDocumentDto,
    file?: ArchivoSubidoDto
  ): Promise<LibraryDocumentDto> {
    await this.verifyAdmin(userId);
    comprobarDocumentoNuevo(dto, file);
    await this.exigirSeccion(dto.sectionId);

    const docId = crypto.randomUUID();
    await this.documentos.crear(documentoNuevo(dto, docId));
    await this.documentos.crearVersion(versionNueva(docId, crypto.randomUUID(), dto.label, file!));

    return (await this.documentos.buscar(docId))!;
  }


  public async updateDocument(userId: string, id: string, dto: UpdateDocumentDto): Promise<LibraryDocumentDto> {
    await this.verifyAdmin(userId);

    const doc = await this.documentos.buscar(id);
    if (!doc) {
      throw new Error('El documento especificado no existe.');
    }

    if (dto.sectionId) {
      await this.exigirSeccion(dto.sectionId);
    }

    const updated = await this.documentos.modificar(id, cambiosDeDocumento(doc, dto));
    if (!updated) {
      throw new Error('No se pudo actualizar el documento.');
    }
    return updated;
  }


  public async deleteDocument(userId: string, id: string): Promise<boolean> {
    await this.verifyAdmin(userId);

    const doc = await this.documentos.buscar(id);
    if (!doc) {
      throw new Error('El documento especificado no existe.');
    }

    for (const v of doc.versions) {
      this.borrarArchivo(v.filename);
    }

    return this.documentos.borrar(id);
  }

  // --- GESTIÓN DE ENLACES ---
  public async createLink(userId: string, dto: CreateLinkDto): Promise<LibraryLinkDto> {
    await this.verifyAdmin(userId);
    comprobarEnlaceNuevo(dto);
    await this.exigirSeccion(dto.sectionId);
    return this.enlaces.crear(enlaceNuevo(dto, crypto.randomUUID()));
  }


  public async updateLink(userId: string, id: string, dto: UpdateLinkDto): Promise<LibraryLinkDto> {
    await this.verifyAdmin(userId);

    const currentLink = await this.enlaces.buscar(id);
    if (!currentLink) {
      throw new Error('El enlace especificado no existe.');
    }

    if (dto.sectionId) {
      await this.exigirSeccion(dto.sectionId);
    }

    const updated = await this.enlaces.modificar(id, cambiosDeEnlace(currentLink, dto));
    if (!updated) {
      throw new Error('No se pudo actualizar el enlace.');
    }
    return updated;
  }


  public async deleteLink(userId: string, id: string): Promise<boolean> {
    await this.verifyAdmin(userId);

    const link = await this.enlaces.buscar(id);
    if (!link) {
      throw new Error('El enlace especificado no existe.');
    }

    return this.enlaces.borrar(id);
  }

  // --- GESTIÓN DE PARTIDAS POV ---
  public async getPovMatchById(id: string, userId?: string): Promise<LibraryPovMatchDto> {
    const match = await this.partidas.buscar(id);
    if (!match) {
      throw new Error('La partida POV especificada no existe.');
    }
    await this.exigirAcceso(match, userId, 'partida');
    return match;
  }


  public async createPovMatch(userId: string, dto: CreatePovMatchDto): Promise<LibraryPovMatchDto> {
    await this.verifyAdmin(userId);
    comprobarPartidaNueva(dto);
    await this.exigirSeccion(dto.sectionId);
    return this.partidas.crear(partidaNueva(dto, crypto.randomUUID(), () => crypto.randomUUID()));
  }


  public async updatePovMatch(userId: string, id: string, dto: UpdatePovMatchDto): Promise<LibraryPovMatchDto> {
    await this.verifyAdmin(userId);

    const currentMatch = await this.partidas.buscar(id);
    if (!currentMatch) {
      throw new Error('La partida POV especificada no existe.');
    }

    if (dto.sectionId) {
      await this.exigirSeccion(dto.sectionId);
    }

    const updated = await this.partidas.modificar(id, cambiosDePartida(currentMatch, dto, () => crypto.randomUUID()));
    if (!updated) {
      throw new Error('No se pudo actualizar la partida POV.');
    }
    return updated;
  }


  public async deletePovMatch(userId: string, id: string): Promise<boolean> {
    await this.verifyAdmin(userId);

    const match = await this.partidas.buscar(id);
    if (!match) {
      throw new Error('La partida POV especificada no existe.');
    }

    return this.partidas.borrar(id);
  }

  // --- VERSIONES ---
  public async addVersion(
    userId: string,
    documentId: string,
    label: string,
    file?: ArchivoSubidoDto
  ): Promise<LibraryDocumentVersionDto> {
    await this.verifyAdmin(userId);
    comprobarVersionNueva(label, file);

    const doc = await this.documentos.buscar(documentId);
    if (!doc) {
      throw new Error('El documento especificado no existe.');
    }

    return this.documentos.crearVersion(versionNueva(documentId, crypto.randomUUID(), label, file!));
  }


  public async deleteVersion(userId: string, id: string): Promise<boolean> {
    await this.verifyAdmin(userId);

    const version = await this.documentos.version(id);
    if (!version) {
      throw new Error('La versión especificada no existe.');
    }

    this.borrarArchivo(version.filename);
    return this.documentos.borrarVersion(id);
  }

  public async getVersionDownloadInfo(
    versionId: string,
    userId?: string
  ): Promise<{ absolutePath: string; originalFilename: string; mimeType: string }> {
    const version = await this.documentos.version(versionId);
    if (!version) {
      throw new Error('La versión del documento solicitada no existe.');
    }

    const doc = await this.documentos.buscar(version.documentId);
    if (!doc) {
      throw new Error('El documento solicitado no existe.');
    }

    await this.exigirAcceso(doc, userId, 'documento');

    const absolutePath = this.documentos.rutaDelArchivo(version.filename);
    if (!absolutePath) {
      throw new Error('El archivo físico del documento no se encuentra en el servidor.');
    }

    return {
      absolutePath,
      originalFilename: version.originalFilename,
      mimeType: version.mimeType
    };
  }

  /** Borra el archivo de una versión; si no se puede, lo apunta y sigue. */
  private borrarArchivo(filename: string): void {
    try {
      this.documentos.borrarArchivo(filename);
    } catch (err) {
      console.error(`Error eliminando archivo físico ${filename}:`, err);
    }
  }
}
