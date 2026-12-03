import type { IBolsasRecientesRepository } from '../../../interfaces/repositories/botc/sala/IBolsasRecientesRepository';

/** Las bolsas que se guardan de cada usuario. */
export const BOLSAS_RECIENTES = 5;

/**
 * Las bolsas que ha montado el narrador virtual en las últimas partidas de cada
 * usuario (las BOLSAS_RECIENTES últimas), para que no repita siempre la misma.
 */
export class BolsasRecientesModel {
  constructor(private readonly bolsas: IBolsasRecientesRepository) {}

  /** Las suyas, la más reciente primero. */
  de(userId: string): Promise<string[][]> {
    return this.bolsas.de(userId, BOLSAS_RECIENTES);
  }

  /** Apunta una; las más antiguas se olvidan. */
  apuntar(userId: string, personajes: string[]): Promise<void> {
    return this.bolsas.apuntar(userId, personajes, BOLSAS_RECIENTES);
  }
}
