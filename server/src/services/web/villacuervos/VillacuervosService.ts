import { VillacuervosRepository } from '@lasecta/backend-comun/repositories/api/VillacuervosRepository';
import { UserRepository } from '../../../repositories/sqlite/web/usuarios/UserRepository';
import type { IVillacuervosRepository } from '@lasecta/backend-comun/interfaces/repositories/IVillacuervosRepository';
import type { IUserRepository } from '../../../interfaces/repositories/web/usuarios/IUserRepository';
import { VillacuervosModel } from '@lasecta/backend-comun/models/villacuervos/VillacuervosModel';
import { UserModel } from '../../../models/web/usuarios/UserModel';
import type { RolVillacuervosDto } from '@lasecta/backend-comun/dto/villacuervos/RolVillacuervosDto';
import type { JinxVillacuervosDto } from '@lasecta/backend-comun/dto/villacuervos/JinxVillacuervosDto';
import type { PaqueteVillacuervosDto } from '@lasecta/backend-comun/dto/villacuervos/PaqueteVillacuervosDto';
import type { TraduccionVillacuervosDto } from '@lasecta/backend-comun/dto/villacuervos/TraduccionVillacuervosDto';
import type { PartidaPublicadaVillacuervosDto } from '@lasecta/backend-comun/dto/villacuervos/PartidaPublicadaVillacuervosDto';
import type { NuevaPartidaPublicadaVillacuervosDto } from '@lasecta/backend-comun/dto/villacuervos/NuevaPartidaPublicadaVillacuervosDto';
import type { CambiosPartidaVillacuervosDto } from '@lasecta/backend-comun/dto/villacuervos/CambiosPartidaVillacuervosDto';
import { organiza } from '../../../models/web/usuarios/roles';

export class VillacuervosService {
  private readonly villacuervos: VillacuervosModel;
  private readonly usuarios: UserModel;

  constructor(
    villacuervos: IVillacuervosRepository = new VillacuervosRepository(),
    usuarios: IUserRepository = new UserRepository()
  ) {
    this.villacuervos = new VillacuervosModel(villacuervos);
    this.usuarios = new UserModel(usuarios);
  }

  private async checkOrganizerPermission(userId: string): Promise<void> {
    const user = await this.usuarios.buscar(userId);
    if (!user) {
      throw new Error('Usuario no encontrado.');
    }
    if (!organiza(user)) {
      throw new Error('Acceso denegado. Se requiere el rol de narrador.');
    }
  }

  /** El culto de La Secta en Villacuervos (VILLACUERVOS_CULT_SLUG). */
  private cultSlug(): string {
    const cultSlug = process.env.VILLACUERVOS_CULT_SLUG;
    if (!cultSlug) {
      throw new Error('La variable VILLACUERVOS_CULT_SLUG no está configurada.');
    }
    return cultSlug;
  }

  async getRoles(): Promise<RolVillacuervosDto[]> {
    return await this.villacuervos.roles();
  }

  async getRoleByKey(key: string): Promise<RolVillacuervosDto> {
    return await this.villacuervos.rol(key);
  }

  async getJinxes(): Promise<JinxVillacuervosDto[]> {
    return await this.villacuervos.jinxes();
  }

  async getTranslationPacks(): Promise<PaqueteVillacuervosDto[]> {
    return await this.villacuervos.paquetes();
  }

  async getTranslationsBySlug(
    slug: string,
    genre?: string,
    markedGenres?: boolean
  ): Promise<TraduccionVillacuervosDto[]> {
    return await this.villacuervos.traducciones(slug, genre, markedGenres);
  }

  async getPendingPlays(): Promise<PartidaPublicadaVillacuervosDto[]> {
    return await this.villacuervos.pendientes(this.cultSlug());
  }

  async createPlay(userId: string, playData: NuevaPartidaPublicadaVillacuervosDto): Promise<PartidaPublicadaVillacuervosDto> {
    await this.checkOrganizerPermission(userId);
    return await this.villacuervos.publicar(this.cultSlug(), playData);
  }

  async updatePlay(
    userId: string,
    playSlug: string,
    playData: CambiosPartidaVillacuervosDto
  ): Promise<PartidaPublicadaVillacuervosDto> {
    await this.checkOrganizerPermission(userId);
    return await this.villacuervos.cambiar(playSlug, playData);
  }
}
