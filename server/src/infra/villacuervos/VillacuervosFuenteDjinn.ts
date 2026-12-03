import { VillacuervosRepository } from '../../repositories/api/comun/VillacuervosRepository';
import type { ReglaDjinnDto } from '../../dto/botc/catalogo/ReglaDjinnDto';
import { PublicJinxSchema } from './esquemas';
import { normalizarIdPersonaje } from '../../models/botc/personajes/idPersonaje';
import { FuenteDjinn } from '../../services/botc/catalogo/FuenteDjinn';

/**
 * Traduce un «jinx» de Villacuervos a nuestro modelo (con los ids del catálogo);
 * null si le falta algo.
 */
export function reglaDesdeVillacuervos(j: PublicJinxSchema): ReglaDjinnDto | null {
  const a = normalizarIdPersonaje(j?.first_role ?? '');
  const b = normalizarIdPersonaje(j?.second_role ?? '');
  const texto = (j?.text ?? '').trim();
  if (!a || !b || a === b || !texto) return null;
  return { personajes: [a, b], texto };
}

/** Villacuervos como fuente de las reglas del Djinn. */
export class VillacuervosFuenteDjinn implements FuenteDjinn {
  constructor(private villacuervos: VillacuervosRepository) {}

  async obtenerReglas(): Promise<ReglaDjinnDto[]> {
    const jinxes = await this.villacuervos.fetchJinxes();
    return jinxes.map(reglaDesdeVillacuervos).filter((r): r is ReglaDjinnDto => r !== null);
  }
}
