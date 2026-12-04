import { BaseBDRepository } from '../../../BaseBDRepository';
import type { IConexionBD } from '@lasecta/backend-comun/interfaces/database/IConexionBD';
import type { ILibraryPovMatchRepository } from '../../../../interfaces/repositories/web/biblioteca/ILibraryPovMatchRepository';
import type { LibraryPovMatchDto } from '../../../../dto/web/biblioteca/LibraryPovMatchDto';
import type { LibraryPovDto } from '../../../../dto/web/biblioteca/LibraryPovDto';
import type { NuevaPartidaPovDto } from '../../../../dto/web/biblioteca/NuevaPartidaPovDto';
import type { CambiosPartidaPovDto } from '../../../../dto/web/biblioteca/CambiosPartidaPovDto';
import type { NuevoPovDto } from '../../../../dto/web/biblioteca/NuevoPovDto';

/** Guarda los POV de una partida, dentro de la transacción que la crea o la cambia. */
async function insertarPovs(bd: IConexionBD, matchId: string, povs: NuevoPovDto[]): Promise<void> {
  for (const pov of povs) {
    await bd.ejecutar(
      'INSERT INTO library_povs (id, matchId, name, sectaUserId, initialAlignment, character, characterType, youtubeUrl, youtubeId, position) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [
        pov.id,
        matchId,
        pov.name,
        pov.sectaUserId || null,
        pov.initialAlignment,
        pov.character,
        pov.characterType,
        pov.youtubeUrl,
        pov.youtubeId || null,
        pov.position
      ]
    );
  }
}

export class LibraryPovMatchRepository extends BaseBDRepository implements ILibraryPovMatchRepository {
  public async getPovsByMatchId(matchId: string): Promise<LibraryPovDto[]> {
    return this.bd.todas<LibraryPovDto>(
      'SELECT id, matchId, name, sectaUserId, initialAlignment, character, characterType, youtubeUrl, youtubeId, position FROM library_povs WHERE matchId = ? ORDER BY position ASC, createdAt ASC',
      [matchId]
    );
  }

  public async getAllPovs(): Promise<LibraryPovDto[]> {
    return this.bd.todas<LibraryPovDto>(
      'SELECT id, matchId, name, sectaUserId, initialAlignment, character, characterType, youtubeUrl, youtubeId, position FROM library_povs ORDER BY position ASC, createdAt ASC'
    );
  }

  public async getPovMatchById(id: string): Promise<LibraryPovMatchDto | undefined> {
    const item = await this.bd.una<any>(
      "SELECT id, sectionId, itemType, title, description, position, accessLevel, allowedRoles, createdAt FROM library_items WHERE id = ? AND itemType = 'pov_match'",
      [id]
    );
    if (!item) return undefined;
    const povs = await this.getPovsByMatchId(id);
    return {
      ...item,
      allowedRoles: item.allowedRoles ? JSON.parse(item.allowedRoles) : [],
      povs
    };
  }

  public async getAllPovMatches(): Promise<LibraryPovMatchDto[]> {
    const rows = await this.bd.todas<any>(
      "SELECT id, sectionId, itemType, title, description, position, accessLevel, allowedRoles, createdAt FROM library_items WHERE itemType = 'pov_match' ORDER BY position ASC, createdAt ASC"
    );
    const allPovs = await this.getAllPovs();
    const povsByMatch = new Map<string, LibraryPovDto[]>();
    for (const pov of allPovs) {
      if (!povsByMatch.has(pov.matchId)) {
        povsByMatch.set(pov.matchId, []);
      }
      povsByMatch.get(pov.matchId)!.push(pov);
    }

    return rows.map(row => ({
      ...row,
      allowedRoles: row.allowedRoles ? JSON.parse(row.allowedRoles) : [],
      povs: povsByMatch.get(row.id) || []
    }));
  }

  public async createPovMatch({
    id, sectionId, title, description, position, accessLevel, allowedRoles, povs
  }: NuevaPartidaPovDto): Promise<LibraryPovMatchDto> {
    await this.bd.transaccion(async (bd) => {
      await bd.ejecutar(
        "INSERT INTO library_items (id, sectionId, itemType, title, description, position, accessLevel, allowedRoles) VALUES (?, ?, 'pov_match', ?, ?, ?, ?, ?)",
        [id, sectionId, title, description || null, position, accessLevel, JSON.stringify(allowedRoles)]
      );

      await bd.ejecutar(
        'INSERT INTO library_pov_matches (itemId) VALUES (?)',
        [id]
      );

      await insertarPovs(bd, id, povs);
    });

    const created = await this.getPovMatchById(id);
    return created!;
  }

  public async updatePovMatch(
    id: string,
    { sectionId, title, description, position, accessLevel, allowedRoles, povs }: CambiosPartidaPovDto
  ): Promise<LibraryPovMatchDto | undefined> {
    const current = await this.getPovMatchById(id);
    if (!current) return undefined;

    const newSectionId = sectionId !== undefined ? sectionId : current.sectionId;
    const newTitle = title !== undefined ? title : current.title;
    const newDesc = description !== undefined ? description : current.description;
    const newPos = position !== undefined ? position : current.position;
    const newAccessLevel = accessLevel !== undefined ? accessLevel : (current.accessLevel || 'all');
    const newAllowedRoles = allowedRoles !== undefined ? allowedRoles : (current.allowedRoles || []);

    await this.bd.transaccion(async (bd) => {
      await bd.ejecutar(
        "UPDATE library_items SET sectionId = ?, title = ?, description = ?, position = ?, accessLevel = ?, allowedRoles = ? WHERE id = ? AND itemType = 'pov_match'",
        [newSectionId, newTitle, newDesc || null, newPos, newAccessLevel, JSON.stringify(newAllowedRoles), id]
      );

      if (povs !== undefined) {
        await bd.ejecutar('DELETE FROM library_povs WHERE matchId = ?', [id]);
        await insertarPovs(bd, id, povs);
      }
    });

    return this.getPovMatchById(id);
  }

  public async deletePovMatch(id: string): Promise<boolean> {
    const result = await this.bd.ejecutar("DELETE FROM library_items WHERE id = ? AND itemType = 'pov_match'", [id]);
    return result.cambios > 0;
  }
}
