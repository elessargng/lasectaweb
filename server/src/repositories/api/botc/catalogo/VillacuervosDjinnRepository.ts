import { BaseVillacuervosRepository } from '@lasecta/backend-comun/repositories/api/BaseVillacuervosRepository';
import type { IFuenteDjinnRepository } from '../../../../interfaces/repositories/botc/catalogo/IFuenteDjinnRepository';
import type { JinxVillacuervosDto } from '@lasecta/backend-comun/dto/villacuervos/JinxVillacuervosDto';
import type { ReglaDjinnDto } from '../../../../dto/botc/catalogo/ReglaDjinnDto';
import { normalizarIdPersonaje } from '../../../../models/botc/personajes/idPersonaje';

/**
 * Traduce un «jinx» de Villacuervos a nuestro modelo (con los ids del catálogo);
 * null si le falta algo.
 */
export function reglaDesdeVillacuervos(j: JinxVillacuervosDto): ReglaDjinnDto | null {
  const a = normalizarIdPersonaje(j?.first_role ?? '');
  const b = normalizarIdPersonaje(j?.second_role ?? '');
  const texto = (j?.text ?? '').trim();
  if (!a || !b || a === b || !texto) return null;
  return { personajes: [a, b], texto };
}

/** Villacuervos como fuente de las reglas del Djinn: pide sus «jinxes» (sin caché). */
export class VillacuervosDjinnRepository extends BaseVillacuervosRepository implements IFuenteDjinnRepository {
  async obtenerReglas(): Promise<ReglaDjinnDto[]> {
    const jinxes = await this.fetchJinxes();
    return jinxes.map(reglaDesdeVillacuervos).filter((r): r is ReglaDjinnDto => r !== null);
  }
}
