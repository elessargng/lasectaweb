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
import type { CambiosEnlaceDto } from '../../../dto/web/biblioteca/CambiosEnlaceDto';
import { type AccessContext, canAccess, contextoDeAcceso, seccionesVisibles } from '../../../models/web/biblioteca/libraryAccess';
import { montarArbol } from '../../../models/web/biblioteca/arbol';
import { prepararPovs } from '../../../models/web/biblioteca/povs';
import { tipoDeEnlace } from '../../../models/web/biblioteca/youtube';
import { SeccionBibliotecaModel } from '../../../models/web/biblioteca/SeccionBibliotecaModel';
import { DocumentoBibliotecaModel } from '../../../models/web/biblioteca/DocumentoBibliotecaModel';
import { EnlaceBibliotecaModel } from '../../../models/web/biblioteca/EnlaceBibliotecaModel';
import { PartidaPovModel } from '../../../models/web/biblioteca/PartidaPovModel';
import { UserModel } from '../../../models/web/usuarios/UserModel';
import { esAdmin } from '../../../models/web/usuarios/roles';

/** El archivo que sube el middleware de subida (multer). */
interface ArchivoSubido {
  filename: string;
  originalname: string;
  mimetype: string;
  size: number;
}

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

    if (!dto.name || dto.name.trim() === '') {
      throw new Error('El nombre de la sección no puede estar vacío.');
    }

    if (dto.parentId) {
      const parent = await this.secciones.buscar(dto.parentId);
      if (!parent) {
        throw new Error('La sección padre especificada no existe.');
      }
    }

    const accessLevel = dto.accessLevel || 'all';
    return this.secciones.crear({
      id: crypto.randomUUID(),
      name: dto.name.trim(),
      parentId: dto.parentId || null,
      position: dto.position ?? 0,
      accessLevel,
      allowedRoles: accessLevel === 'roles' ? (dto.allowedRoles || []) : [],
      icon: dto.icon ? dto.icon.trim() : null
    });
  }

  public async updateSection(userId: string, id: string, dto: UpdateSectionDto): Promise<LibrarySectionDto> {
    await this.verifyAdmin(userId);

    const section = await this.secciones.buscar(id);
    if (!section) {
      throw new Error('La sección especificada no existe.');
    }

    if (dto.parentId === id) {
      throw new Error('Una sección no puede ser su propio padre.');
    }

    const updated = await this.secciones.modificar(id, {
      name: dto.name?.trim(),
      parentId: dto.parentId,
      position: dto.position,
      accessLevel: dto.accessLevel,
      // Si se pasa a un nivel distinto de 'roles', los roles dejan de tener sentido
      allowedRoles: dto.accessLevel !== undefined && dto.accessLevel !== 'roles' ? [] : dto.allowedRoles,
      icon: dto.icon === undefined ? undefined : (dto.icon ? dto.icon.trim() : null)
    });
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
    file?: ArchivoSubido
  ): Promise<LibraryDocumentDto> {
    await this.verifyAdmin(userId);

    if (!dto.title || dto.title.trim() === '') {
      throw new Error('El título del documento es obligatorio.');
    }
    if (!dto.sectionId) {
      throw new Error('Debe especificar una sección para el documento.');
    }
    if (!file) {
      throw new Error('Debe subir al menos una versión en archivo para el documento.');
    }
    if (!dto.label || dto.label.trim() === '') {
      throw new Error('Debe especificar una etiqueta para la versión del documento (ej: PDF).');
    }

    await this.exigirSeccion(dto.sectionId);

    const docId = crypto.randomUUID();
    await this.documentos.crear({
      id: docId,
      sectionId: dto.sectionId,
      title: dto.title.trim(),
      description: dto.description,
      position: dto.position ?? 0,
      accessLevel: dto.accessLevel || 'all',
      allowedRoles: dto.allowedRoles || []
    });
    await this.documentos.crearVersion({
      id: crypto.randomUUID(),
      documentId: docId,
      label: dto.label.trim(),
      filename: file.filename,
      originalFilename: file.originalname,
      mimeType: file.mimetype,
      fileSize: file.size
    });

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

    const updated = await this.documentos.modificar(id, {
      sectionId: dto.sectionId,
      title: dto.title?.trim(),
      description: dto.description,
      position: dto.position,
      accessLevel: dto.accessLevel,
      allowedRoles: dto.allowedRoles
    });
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

    if (!dto.title || dto.title.trim() === '') {
      throw new Error('El título del enlace es obligatorio.');
    }
    if (!dto.url || dto.url.trim() === '') {
      throw new Error('La dirección URL del enlace es obligatoria.');
    }
    if (!dto.sectionId) {
      throw new Error('Debe especificar una sección para el enlace.');
    }

    await this.exigirSeccion(dto.sectionId);

    const url = dto.url.trim();
    return this.enlaces.crear({
      id: crypto.randomUUID(),
      sectionId: dto.sectionId,
      title: dto.title.trim(),
      url,
      ...tipoDeEnlace(url),
      description: dto.description,
      position: dto.position ?? 0,
      accessLevel: dto.accessLevel || 'all',
      allowedRoles: dto.allowedRoles || []
    });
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

    const cambios: CambiosEnlaceDto = {
      sectionId: dto.sectionId,
      title: dto.title?.trim(),
      url: dto.url !== undefined ? dto.url.trim() : currentLink.url,
      linkType: currentLink.linkType,
      thumbnailUrl: currentLink.thumbnailUrl,
      description: dto.description,
      position: dto.position,
      accessLevel: dto.accessLevel,
      allowedRoles: dto.allowedRoles
    };
    // Si cambia la URL, cambia con ella su tipo (y su miniatura)
    if (dto.url !== undefined) {
      Object.assign(cambios, { thumbnailUrl: undefined }, tipoDeEnlace(cambios.url!));
    }

    const updated = await this.enlaces.modificar(id, cambios);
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

    const ctx = await this.buildAccessContext(userId);
    if (!canAccess(match, ctx)) {
      throw new Error(
        ctx.isAuthenticated
          ? 'No tienes permisos suficientes para acceder a esta partida POV.'
          : 'No tienes permisos suficientes para acceder a esta partida POV. Debes iniciar sesión.'
      );
    }

    if (!seccionesVisibles(await this.secciones.todas(), ctx).has(match.sectionId)) {
      throw new Error(
        ctx.isAuthenticated
          ? 'No tienes permisos suficientes para acceder a la carpeta que contiene esta partida.'
          : 'No tienes permisos suficientes para acceder a esta partida. Debes iniciar sesión.'
      );
    }

    return match;
  }

  public async createPovMatch(userId: string, dto: CreatePovMatchDto): Promise<LibraryPovMatchDto> {
    await this.verifyAdmin(userId);

    if (!dto.title || dto.title.trim() === '') {
      throw new Error('El título de la partida POV es obligatorio.');
    }
    if (!dto.sectionId) {
      throw new Error('Debe especificar una sección para la partida POV.');
    }

    await this.exigirSeccion(dto.sectionId);

    return this.partidas.crear({
      id: crypto.randomUUID(),
      sectionId: dto.sectionId,
      title: dto.title.trim(),
      description: dto.description,
      position: dto.position ?? 0,
      accessLevel: dto.accessLevel || 'all',
      allowedRoles: dto.allowedRoles || [],
      povs: prepararPovs(dto.povs || [], () => crypto.randomUUID())
    });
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

    const updated = await this.partidas.modificar(id, {
      sectionId: dto.sectionId,
      title: dto.title?.trim(),
      description: dto.description,
      position: dto.position,
      accessLevel: dto.accessLevel,
      allowedRoles: dto.allowedRoles,
      povs: dto.povs !== undefined ? prepararPovs(dto.povs, () => crypto.randomUUID()) : undefined
    });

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
    file?: ArchivoSubido
  ): Promise<LibraryDocumentVersionDto> {
    await this.verifyAdmin(userId);

    if (!file) {
      throw new Error('Debe adjuntar un archivo para la nueva versión.');
    }
    if (!label || label.trim() === '') {
      throw new Error('Debe especificar una etiqueta para la versión.');
    }

    const doc = await this.documentos.buscar(documentId);
    if (!doc) {
      throw new Error('El documento especificado no existe.');
    }

    return this.documentos.crearVersion({
      id: crypto.randomUUID(),
      documentId,
      label: label.trim(),
      filename: file.filename,
      originalFilename: file.originalname,
      mimeType: file.mimetype,
      fileSize: file.size
    });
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

    const ctx = await this.buildAccessContext(userId);

    if (!canAccess(doc, ctx)) {
      throw new Error(
        ctx.isAuthenticated
          ? 'No tienes permisos suficientes para descargar este documento.'
          : 'No tienes permisos suficientes para descargar este documento. Debes iniciar sesión.'
      );
    }

    // Cascada restrictiva: la carpeta contenedora y sus ancestros también deben ser visibles
    if (!seccionesVisibles(await this.secciones.todas(), ctx).has(doc.sectionId)) {
      throw new Error(
        ctx.isAuthenticated
          ? 'No tienes permisos suficientes para acceder a la carpeta que contiene este documento.'
          : 'No tienes permisos suficientes para acceder a este documento. Debes iniciar sesión.'
      );
    }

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
