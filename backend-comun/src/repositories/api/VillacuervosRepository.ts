import { BaseVillacuervosRepository } from './BaseVillacuervosRepository';
import type { IVillacuervosRepository } from '../../interfaces/repositories/IVillacuervosRepository';
import type { RolVillacuervosDto } from '../../dto/villacuervos/RolVillacuervosDto';
import type { JinxVillacuervosDto } from '../../dto/villacuervos/JinxVillacuervosDto';
import type { PaqueteVillacuervosDto } from '../../dto/villacuervos/PaqueteVillacuervosDto';
import type { TraduccionVillacuervosDto } from '../../dto/villacuervos/TraduccionVillacuervosDto';
import type { PartidaPublicadaVillacuervosDto } from '../../dto/villacuervos/PartidaPublicadaVillacuervosDto';
import type { NuevaPartidaPublicadaVillacuervosDto } from '../../dto/villacuervos/NuevaPartidaPublicadaVillacuervosDto';
import type { CambiosPartidaVillacuervosDto } from '../../dto/villacuervos/CambiosPartidaVillacuervosDto';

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
    const error = `Failed to fetch pending plays for cult '${cultSlug}' from Villacuervos`;
    return this.conKey(`/plays/cult/${encodeURIComponent(cultSlug)}/pending/`, error);
  }

  async createPlay(cultSlug: string, playData: NuevaPartidaPublicadaVillacuervosDto): Promise<PartidaPublicadaVillacuervosDto> {
    return this.conKey(`/plays/cult/${encodeURIComponent(cultSlug)}/`, 'Failed to create play in Villacuervos', enviar('POST', playData));
  }

  async updatePlay(playSlug: string, playData: CambiosPartidaVillacuervosDto): Promise<PartidaPublicadaVillacuervosDto> {
    const error = `Failed to update play '${playSlug}' in Villacuervos`;
    return this.conKey(`/plays/${encodeURIComponent(playSlug)}/`, error, enviar('PATCH', playData));
  }

  /** Una petición con la key de la API: su JSON, o `error` con el motivo y lo que haya contestado. */
  private async conKey<T>(ruta: string, error: string, peticion: RequestInit = {}): Promise<T> {
    if (!this.apiToken) throw new Error('VILLACUERVOS_API_TOKEN no configurado en el servidor.');
    const headers = { accept: 'application/json', 'X-Api-Key': this.apiToken, ...(peticion.headers as Record<string, string>) };
    const response = await fetch(`${this.baseUrl}${ruta}`, { ...peticion, headers });
    if (!response.ok) throw new Error(`${error}: ${response.statusText}. Detalle: ${await response.text()}`);
    return (await response.json()) as T;
  }
}

/** Una petición que manda esos datos en JSON. */
function enviar(method: 'POST' | 'PATCH', datos: unknown): RequestInit {
  return { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(datos) };
}
