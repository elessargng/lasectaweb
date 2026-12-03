import { BaseVillacuervosRepository } from './BaseVillacuervosRepository';
import type { IVillacuervosRepository } from '../../../interfaces/repositories/comun/IVillacuervosRepository';
import type { RolVillacuervosDto } from '../../../dto/comun/villacuervos/RolVillacuervosDto';
import type { JinxVillacuervosDto } from '../../../dto/comun/villacuervos/JinxVillacuervosDto';
import type { PaqueteVillacuervosDto } from '../../../dto/comun/villacuervos/PaqueteVillacuervosDto';
import type { TraduccionVillacuervosDto } from '../../../dto/comun/villacuervos/TraduccionVillacuervosDto';
import type { PartidaPublicadaVillacuervosDto } from '../../../dto/comun/villacuervos/PartidaPublicadaVillacuervosDto';
import type { NuevaPartidaPublicadaVillacuervosDto } from '../../../dto/comun/villacuervos/NuevaPartidaPublicadaVillacuervosDto';
import type { CambiosPartidaVillacuervosDto } from '../../../dto/comun/villacuervos/CambiosPartidaVillacuervosDto';

/** La API pública de Villacuervos tal cual, con caché (la sincronización del catálogo lee sin ella: ver repositories/api/botc/catalogo). */
export class VillacuervosRepository extends BaseVillacuervosRepository implements IVillacuervosRepository {
  async getRoles(): Promise<RolVillacuervosDto[]> {
    return this.getCachedOrFetch('roles', () => this.fetchRoles());
  }

  async getRoleByKey(key: string): Promise<RolVillacuervosDto> {
    return this.getCachedOrFetch(`role-${key}`, () =>
      this.leer<RolVillacuervosDto>(`${this.baseUrl}/roles/${encodeURIComponent(key)}/`, `Failed to fetch role '${key}' from Villacuervos`),
    );
  }

  async getJinxes(): Promise<JinxVillacuervosDto[]> {
    return this.getCachedOrFetch('jinxes', () => this.fetchJinxes());
  }

  async getTranslationPacks(): Promise<PaqueteVillacuervosDto[]> {
    return this.getCachedOrFetch('translation-packs', () => this.fetchTranslationPacks());
  }

  async getTranslationsBySlug(
    slug: string,
    genre: string = 'male',
    markedGenres: boolean = true
  ): Promise<TraduccionVillacuervosDto[]> {
    const cacheKey = `translations-${slug}-${genre}-${markedGenres}`;
    return this.getCachedOrFetch(cacheKey, () => this.fetchTranslationsBySlug(slug, genre, markedGenres));
  }

  // --- Endpoints con Token de API ( plays ) ---

  async getPendingPlays(cultSlug: string): Promise<PartidaPublicadaVillacuervosDto[]> {
    if (!this.apiToken) {
      throw new Error('VILLACUERVOS_API_TOKEN no configurado en el servidor.');
    }
    const response = await fetch(`${this.baseUrl}/plays/cult/${encodeURIComponent(cultSlug)}/pending/`, {
      headers: {
        accept: 'application/json',
        'X-Api-Key': this.apiToken
      }
    });
    if (!response.ok) {
      throw new Error(`Failed to fetch pending plays for cult '${cultSlug}' from Villacuervos: ${response.statusText}`);
    }
    return await response.json() as PartidaPublicadaVillacuervosDto[];
  }

  async createPlay(cultSlug: string, playData: NuevaPartidaPublicadaVillacuervosDto): Promise<PartidaPublicadaVillacuervosDto> {
    if (!this.apiToken) {
      throw new Error('VILLACUERVOS_API_TOKEN no configurado en el servidor.');
    }
    const response = await fetch(`${this.baseUrl}/plays/cult/${encodeURIComponent(cultSlug)}/`, {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'Content-Type': 'application/json',
        'X-Api-Key': this.apiToken
      },
      body: JSON.stringify(playData)
    });
    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Failed to create play in Villacuervos: ${response.statusText}. Detalle: ${errText}`);
    }
    return await response.json() as PartidaPublicadaVillacuervosDto;
  }

  async updatePlay(playSlug: string, playData: CambiosPartidaVillacuervosDto): Promise<PartidaPublicadaVillacuervosDto> {
    if (!this.apiToken) {
      throw new Error('VILLACUERVOS_API_TOKEN no configurado en el servidor.');
    }
    const response = await fetch(`${this.baseUrl}/plays/${encodeURIComponent(playSlug)}/`, {
      method: 'PATCH',
      headers: {
        accept: 'application/json',
        'Content-Type': 'application/json',
        'X-Api-Key': this.apiToken
      },
      body: JSON.stringify(playData)
    });
    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Failed to update play '${playSlug}' in Villacuervos: ${response.statusText}. Detalle: ${errText}`);
    }
    return await response.json() as PartidaPublicadaVillacuervosDto;
  }
}
