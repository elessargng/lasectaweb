import type { RolVillacuervosDto } from '../../dto/villacuervos/RolVillacuervosDto';
import type { JinxVillacuervosDto } from '../../dto/villacuervos/JinxVillacuervosDto';
import type { PaqueteVillacuervosDto } from '../../dto/villacuervos/PaqueteVillacuervosDto';
import type { TraduccionVillacuervosDto } from '../../dto/villacuervos/TraduccionVillacuervosDto';
import type { PartidaPublicadaVillacuervosDto } from '../../dto/villacuervos/PartidaPublicadaVillacuervosDto';
import type { NuevaPartidaPublicadaVillacuervosDto } from '../../dto/villacuervos/NuevaPartidaPublicadaVillacuervosDto';
import type { CambiosPartidaVillacuervosDto } from '../../dto/villacuervos/CambiosPartidaVillacuervosDto';

/** La API pública de Villacuervos tal cual (con caché): sus roles, traducciones y partidas. */
export interface IVillacuervosRepository {
  getRoles(): Promise<RolVillacuervosDto[]>;
  getRoleByKey(key: string): Promise<RolVillacuervosDto>;
  getJinxes(): Promise<JinxVillacuervosDto[]>;
  getTranslationPacks(): Promise<PaqueteVillacuervosDto[]>;
  getTranslationsBySlug(slug: string, genre?: string, markedGenres?: boolean): Promise<TraduccionVillacuervosDto[]>;
  /** Las partidas pendientes de un culto (con la key de la API). */
  getPendingPlays(cultSlug: string): Promise<PartidaPublicadaVillacuervosDto[]>;
  createPlay(cultSlug: string, playData: NuevaPartidaPublicadaVillacuervosDto): Promise<PartidaPublicadaVillacuervosDto>;
  updatePlay(playSlug: string, playData: CambiosPartidaVillacuervosDto): Promise<PartidaPublicadaVillacuervosDto>;
}
