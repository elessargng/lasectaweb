import { BaseBDRepository } from '../../../BaseBDRepository';
import type { ILibraryItemRepository } from '../../../../interfaces/repositories/web/biblioteca/ILibraryItemRepository';
import type { LibrarySectionDto } from '../../../../dto/web/biblioteca/LibrarySectionDto';
import type { BaseLibraryItemDto } from '../../../../dto/web/biblioteca/BaseLibraryItemDto';
import type { NuevaSeccionDto } from '../../../../dto/web/biblioteca/NuevaSeccionDto';
import type { UpdateSectionDto } from '../../../../dto/web/biblioteca/UpdateSectionDto';

const SECTION_COLUMNS = 'id, name, parentId, position, icon, accessLevel, allowedRoles, createdAt';

export class LibraryItemRepository extends BaseBDRepository implements ILibraryItemRepository {
  private mapSection(row: any): LibrarySectionDto {
    return {
      ...row,
      icon: row.icon || null,
      accessLevel: row.accessLevel || 'all',
      allowedRoles: row.allowedRoles ? JSON.parse(row.allowedRoles) : []
    };
  }

  // --- SECCIONES ---
  public async getAllSections(): Promise<LibrarySectionDto[]> {
    const rows = await this.bd.todas<any>(
      `SELECT ${SECTION_COLUMNS} FROM library_sections ORDER BY position ASC, createdAt ASC`
    );
    return rows.map(r => this.mapSection(r));
  }

  public async getSectionById(id: string): Promise<LibrarySectionDto | undefined> {
    const row = await this.bd.una<any>(
      `SELECT ${SECTION_COLUMNS} FROM library_sections WHERE id = ?`,
      [id]
    );
    return row ? this.mapSection(row) : undefined;
  }

  public async createSection({ id, name, parentId, position, accessLevel, allowedRoles, icon }: NuevaSeccionDto): Promise<LibrarySectionDto> {
    await this.bd.ejecutar(
      'INSERT INTO library_sections (id, name, parentId, position, icon, accessLevel, allowedRoles) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [id, name, parentId, position, icon, accessLevel, JSON.stringify(allowedRoles || [])]
    );
    const created = await this.getSectionById(id);
    return created!;
  }

  public async updateSection(
    id: string,
    { name, parentId, position, accessLevel, allowedRoles, icon }: UpdateSectionDto
  ): Promise<LibrarySectionDto | undefined> {
    const current = await this.getSectionById(id);
    if (!current) return undefined;

    const newName = name !== undefined ? name : current.name;
    const newParentId = parentId !== undefined ? parentId : current.parentId;
    const newPosition = position !== undefined ? position : current.position;
    const newAccessLevel = accessLevel !== undefined ? accessLevel : (current.accessLevel || 'all');
    const newAllowedRoles = allowedRoles !== undefined ? allowedRoles : (current.allowedRoles || []);
    const newIcon = icon !== undefined ? icon : (current.icon ?? null);

    await this.bd.ejecutar(
      'UPDATE library_sections SET name = ?, parentId = ?, position = ?, icon = ?, accessLevel = ?, allowedRoles = ? WHERE id = ?',
      [newName, newParentId, newPosition, newIcon, newAccessLevel, JSON.stringify(newAllowedRoles), id]
    );
    return this.getSectionById(id);
  }

  public async deleteSection(id: string): Promise<boolean> {
    const result = await this.bd.ejecutar('DELETE FROM library_sections WHERE id = ?', [id]);
    return result.cambios > 0;
  }

  public async countSubItems(sectionId: string): Promise<number> {
    const query = `
      WITH RECURSIVE section_tree(id) AS (
        SELECT id FROM library_sections WHERE id = ?
        UNION ALL
        SELECT s.id FROM library_sections s
        JOIN section_tree st ON s.parentId = st.id
      )
      SELECT COUNT(*) as count
      FROM library_items
      WHERE sectionId IN (SELECT id FROM section_tree)
    `;
    const row = await this.bd.una<{ count: number }>(query, [sectionId]);
    return row ? row.count : 0;
  }

  // --- BASE LIBRARY ITEMS ---
  public async getAllRawItems(): Promise<BaseLibraryItemDto[]> {
    const items = await this.bd.todas<any>(
      'SELECT id, sectionId, itemType, title, description, position, accessLevel, allowedRoles, createdAt FROM library_items ORDER BY position ASC, createdAt ASC'
    );
    return items.map(i => ({
      ...i,
      allowedRoles: i.allowedRoles ? JSON.parse(i.allowedRoles) : []
    }));
  }
}
