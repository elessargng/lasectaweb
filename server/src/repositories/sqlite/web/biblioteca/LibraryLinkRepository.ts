import { BaseBDRepository } from '../../../BaseBDRepository';
import type { ILibraryLinkRepository } from '../../../../interfaces/repositories/web/biblioteca/ILibraryLinkRepository';
import type { LibraryLinkDto } from '../../../../dto/web/biblioteca/LibraryLinkDto';
import type { NuevoEnlaceDto } from '../../../../dto/web/biblioteca/NuevoEnlaceDto';
import type { CambiosEnlaceDto } from '../../../../dto/web/biblioteca/CambiosEnlaceDto';

export class LibraryLinkRepository extends BaseBDRepository implements ILibraryLinkRepository {
  public async getLinkById(id: string): Promise<LibraryLinkDto | undefined> {
    const row = await this.bd.una<any>(
      `SELECT i.id, i.sectionId, i.itemType, i.title, i.description, i.position, i.accessLevel, i.allowedRoles, i.createdAt,
              l.url, l.linkType, l.thumbnailUrl
       FROM library_items i
       INNER JOIN library_links l ON i.id = l.itemId
       WHERE i.id = ? AND i.itemType = 'link'`,
      [id]
    );
    if (!row) return undefined;
    return {
      ...row,
      allowedRoles: row.allowedRoles ? JSON.parse(row.allowedRoles) : []
    };
  }

  public async getAllLinks(): Promise<LibraryLinkDto[]> {
    const rows = await this.bd.todas<any>(
      `SELECT i.id, i.sectionId, i.itemType, i.title, i.description, i.position, i.accessLevel, i.allowedRoles, i.createdAt,
              l.url, l.linkType, l.thumbnailUrl
       FROM library_items i
       INNER JOIN library_links l ON i.id = l.itemId
       WHERE i.itemType = 'link'
       ORDER BY i.position ASC, i.createdAt ASC`
    );
    return rows.map(row => ({
      ...row,
      allowedRoles: row.allowedRoles ? JSON.parse(row.allowedRoles) : []
    }));
  }

  public async createLink({
    id, sectionId, title, url, linkType, thumbnailUrl, description, position, accessLevel, allowedRoles
  }: NuevoEnlaceDto): Promise<LibraryLinkDto> {
    await this.bd.transaccion(async (bd) => {
      await bd.ejecutar(
        "INSERT INTO library_items (id, sectionId, itemType, title, description, position, accessLevel, allowedRoles) VALUES (?, ?, 'link', ?, ?, ?, ?, ?)",
        [id, sectionId, title, description || null, position, accessLevel, JSON.stringify(allowedRoles)]
      );

      await bd.ejecutar(
        'INSERT INTO library_links (itemId, url, linkType, thumbnailUrl) VALUES (?, ?, ?, ?)',
        [id, url, linkType, thumbnailUrl || null]
      );
    });

    const created = await this.getLinkById(id);
    return created!;
  }

  public async updateLink(
    id: string,
    { sectionId, title, url, linkType, thumbnailUrl, description, position, accessLevel, allowedRoles }: CambiosEnlaceDto
  ): Promise<LibraryLinkDto | undefined> {
    const current = await this.getLinkById(id);
    if (!current) return undefined;

    const newSectionId = sectionId !== undefined ? sectionId : current.sectionId;
    const newTitle = title !== undefined ? title : current.title;
    const newDesc = description !== undefined ? description : current.description;
    const newPos = position !== undefined ? position : current.position;
    const newAccessLevel = accessLevel !== undefined ? accessLevel : (current.accessLevel || 'all');
    const newAllowedRoles = allowedRoles !== undefined ? allowedRoles : (current.allowedRoles || []);

    const newUrl = url !== undefined ? url : current.url;
    const newLinkType = linkType !== undefined ? linkType : current.linkType;
    const newThumbnailUrl = thumbnailUrl !== undefined ? thumbnailUrl : current.thumbnailUrl;

    await this.bd.transaccion(async (bd) => {
      await bd.ejecutar(
        "UPDATE library_items SET sectionId = ?, title = ?, description = ?, position = ?, accessLevel = ?, allowedRoles = ? WHERE id = ? AND itemType = 'link'",
        [newSectionId, newTitle, newDesc || null, newPos, newAccessLevel, JSON.stringify(newAllowedRoles), id]
      );

      await bd.ejecutar(
        'UPDATE library_links SET url = ?, linkType = ?, thumbnailUrl = ? WHERE itemId = ?',
        [newUrl, newLinkType, newThumbnailUrl || null, id]
      );
    });

    return this.getLinkById(id);
  }

  public async deleteLink(id: string): Promise<boolean> {
    const result = await this.bd.ejecutar("DELETE FROM library_items WHERE id = ? AND itemType = 'link'", [id]);
    return result.cambios > 0;
  }
}
