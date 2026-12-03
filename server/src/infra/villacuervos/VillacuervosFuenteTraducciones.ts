import { VillacuervosRepository } from '../../repositories/api/comun/VillacuervosRepository';
import { Genero } from '../../models/botc/catalogo/Genero';
import type { IdiomaDto } from '../../dto/botc/catalogo/IdiomaDto';
import type { TraduccionPersonajeDto } from '../../dto/botc/catalogo/TraduccionPersonajeDto';
import { FuenteTraducciones } from '../../services/botc/catalogo/FuenteTraducciones';
import { idiomaDesdeVillacuervos, traduccionDesdeVillacuervos } from './TraduccionMapper';

const GENEROS_VILLACUERVOS: Record<Genero, string> = { masculino: 'male', femenino: 'female' };

/** Villacuervos como fuente de traducciones: pide sus paquetes y los traduce a nuestro modelo. */
export class VillacuervosFuenteTraducciones implements FuenteTraducciones {
  constructor(private villacuervos: VillacuervosRepository) {}

  async obtenerIdiomas(): Promise<IdiomaDto[]> {
    const paquetes = await this.villacuervos.fetchTranslationPacks();
    return paquetes.map(idiomaDesdeVillacuervos).filter((i): i is IdiomaDto => i !== null);
  }

  async obtenerTraducciones(idiomaId: string, genero: Genero | null): Promise<TraduccionPersonajeDto[]> {
    // Tal cual lo da Villacuervos en ese género, nombres incluidos (sin
    // marked_genres): «Pitoniso» y «jugadores», o «Pitonisa» y «jugadoras».
    const traducciones = await this.villacuervos.fetchTranslationsBySlug(
      idiomaId,
      GENEROS_VILLACUERVOS[genero ?? 'masculino'],
      false,
    );
    return traducciones.map(traduccionDesdeVillacuervos).filter((t): t is TraduccionPersonajeDto => t !== null);
  }
}
