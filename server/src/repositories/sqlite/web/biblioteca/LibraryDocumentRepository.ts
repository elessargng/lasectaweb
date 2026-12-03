import { BaseBDRepository } from '../../../BaseBDRepository';
import type { ILibraryDocumentRepository } from '../../../../interfaces/repositories/web/biblioteca/ILibraryDocumentRepository';
import type { LibraryDocumentDto } from '../../../../dto/web/biblioteca/LibraryDocumentDto';
import type { LibraryDocumentVersionDto } from '../../../../dto/web/biblioteca/LibraryDocumentVersionDto';
import type { NuevoDocumentoDto } from '../../../../dto/web/biblioteca/NuevoDocumentoDto';
import type { UpdateDocumentDto } from '../../../../dto/web/biblioteca/UpdateDocumentDto';
import type { NuevaVersionDto } from '../../../../dto/web/biblioteca/NuevaVersionDto';

export class LibraryDocumentRepository extends BaseBDRepository implements ILibraryDocumentRepository {
  public async getVersionsByDocumentId(documentId: string): Promise<LibraryDocumentVersionDto[]> {
    return this.bd.todas<LibraryDocumentVersionDto>(
      'SELECT id, documentId, label, filename, originalFilename, mimeType, fileSize, createdAt FROM library_document_versions WHERE documentId = ? ORDER BY createdAt ASC',
      [documentId]
    );
  }

  public async getAllVersions(): Promise<LibraryDocumentVersionDto[]> {
    return this.bd.todas<LibraryDocumentVersionDto>(
      'SELECT id, documentId, label, filename, originalFilename, mimeType, fileSize, createdAt FROM library_document_versions ORDER BY createdAt ASC'
    );
  }

  public async getVersionById(id: string): Promise<LibraryDocumentVersionDto | undefined> {
    return this.bd.una<LibraryDocumentVersionDto>(
      'SELECT id, documentId, label, filename, originalFilename, mimeType, fileSize, createdAt FROM library_document_versions WHERE id = ?',
      [id]
    );
  }

  public async getDocumentById(id: string): Promise<LibraryDocumentDto | undefined> {
    const item = await this.bd.una<any>(
      "SELECT id, sectionId, itemType, title, description, position, accessLevel, allowedRoles, createdAt FROM library_items WHERE id = ? AND itemType = 'document'",
      [id]
    );
    if (!item) return undefined;
    const versions = await this.getVersionsByDocumentId(id);
    return {
      ...item,
      allowedRoles: item.allowedRoles ? JSON.parse(item.allowedRoles) : [],
      versions
    };
  }

  public async createDocument({ id, sectionId, title, description, position, accessLevel, allowedRoles }: NuevoDocumentoDto): Promise<LibraryDocumentDto> {
    await this.bd.ejecutar(
      "INSERT INTO library_items (id, sectionId, itemType, title, description, position, accessLevel, allowedRoles) VALUES (?, ?, 'document', ?, ?, ?, ?, ?)",
      [id, sectionId, title, description || null, position, accessLevel, JSON.stringify(allowedRoles)]
    );
    const created = await this.getDocumentById(id);
    return created!;
  }

  public async updateDocument(
    id: string,
    { sectionId, title, description, position, accessLevel, allowedRoles }: UpdateDocumentDto
  ): Promise<LibraryDocumentDto | undefined> {
    const current = await this.getDocumentById(id);
    if (!current) return undefined;

    const newSectionId = sectionId !== undefined ? sectionId : current.sectionId;
    const newTitle = title !== undefined ? title : current.title;
    const newDesc = description !== undefined ? description : current.description;
    const newPos = position !== undefined ? position : current.position;
    const newAccessLevel = accessLevel !== undefined ? accessLevel : (current.accessLevel || 'all');
    const newAllowedRoles = allowedRoles !== undefined ? allowedRoles : (current.allowedRoles || []);

    await this.bd.ejecutar(
      'UPDATE library_items SET sectionId = ?, title = ?, description = ?, position = ?, accessLevel = ?, allowedRoles = ? WHERE id = ? AND itemType = \'document\'',
      [newSectionId, newTitle, newDesc || null, newPos, newAccessLevel, JSON.stringify(newAllowedRoles), id]
    );
    return this.getDocumentById(id);
  }

  public async deleteDocument(id: string): Promise<boolean> {
    const result = await this.bd.ejecutar("DELETE FROM library_items WHERE id = ? AND itemType = 'document'", [id]);
    return result.cambios > 0;
  }

  public async createVersion({ id, documentId, label, filename, originalFilename, mimeType, fileSize }: NuevaVersionDto): Promise<LibraryDocumentVersionDto> {
    await this.bd.ejecutar(
      'INSERT INTO library_document_versions (id, documentId, label, filename, originalFilename, mimeType, fileSize) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [id, documentId, label, filename, originalFilename, mimeType, fileSize]
    );
    const version = await this.getVersionById(id);
    return version!;
  }

  public async deleteVersion(id: string): Promise<boolean> {
    const result = await this.bd.ejecutar('DELETE FROM library_document_versions WHERE id = ?', [id]);
    return result.cambios > 0;
  }
}
