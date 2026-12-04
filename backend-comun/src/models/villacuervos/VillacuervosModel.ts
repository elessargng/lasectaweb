import type { IVillacuervosRepository } from '../../interfaces/repositories/IVillacuervosRepository';
import type { RolVillacuervosDto } from '../../dto/villacuervos/RolVillacuervosDto';
import type { JinxVillacuervosDto } from '../../dto/villacuervos/JinxVillacuervosDto';
import type { PaqueteVillacuervosDto } from '../../dto/villacuervos/PaqueteVillacuervosDto';
import type { TraduccionVillacuervosDto } from '../../dto/villacuervos/TraduccionVillacuervosDto';
import type { PartidaPublicadaVillacuervosDto } from '../../dto/villacuervos/PartidaPublicadaVillacuervosDto';
import type { NuevaPartidaPublicadaVillacuervosDto } from '../../dto/villacuervos/NuevaPartidaPublicadaVillacuervosDto';
import type { CambiosPartidaVillacuervosDto } from '../../dto/villacuervos/CambiosPartidaVillacuervosDto';

/** Villacuervos tal cual: sus roles, sus traducciones y las partidas del culto. */
export class VillacuervosModel {
  constructor(private readonly villacuervos: IVillacuervosRepository) {}

  roles(): Promise<RolVillacuervosDto[]> {
    return this.villacuervos.getRoles();
  }

  rol(key: string): Promise<RolVillacuervosDto> {
    return this.villacuervos.getRoleByKey(key);
  }

  jinxes(): Promise<JinxVillacuervosDto[]> {
    return this.villacuervos.getJinxes();
  }

  paquetes(): Promise<PaqueteVillacuervosDto[]> {
    return this.villacuervos.getTranslationPacks();
  }

  traducciones(slug: string, genre?: string, markedGenres?: boolean): Promise<TraduccionVillacuervosDto[]> {
    return this.villacuervos.getTranslationsBySlug(slug, genre, markedGenres);
  }

  pendientes(cultSlug: string): Promise<PartidaPublicadaVillacuervosDto[]> {
    return this.villacuervos.getPendingPlays(cultSlug);
  }

  publicar(cultSlug: string, partida: NuevaPartidaPublicadaVillacuervosDto): Promise<PartidaPublicadaVillacuervosDto> {
    return this.villacuervos.createPlay(cultSlug, partida);
  }

  cambiar(playSlug: string, cambios: CambiosPartidaVillacuervosDto): Promise<PartidaPublicadaVillacuervosDto> {
    return this.villacuervos.updatePlay(playSlug, cambios);
  }
}
