import { VillacuervosRepository } from '../../repositories/api/comun/VillacuervosRepository';
import type { PersonajeDeFuenteDto } from '../../dto/botc/catalogo/PersonajeDeFuenteDto';
import { FuentePersonajes } from '../../services/botc/catalogo/FuentePersonajes';
import { personajeDesdeVillacuervos } from './PersonajeMapper';

/** Villacuervos como fuente de personajes: pide sus datos y los traduce a nuestro modelo. */
export class VillacuervosFuentePersonajes implements FuentePersonajes {
  constructor(private villacuervos: VillacuervosRepository) {}

  async obtenerPersonajes(): Promise<PersonajeDeFuenteDto[]> {
    const roles = await this.villacuervos.fetchRoles();
    return roles.map(personajeDesdeVillacuervos).filter((p): p is PersonajeDeFuenteDto => p !== null);
  }

  descargarIcono(url: string): Promise<Buffer | null> {
    return this.villacuervos.descargarImagen(url);
  }
}
