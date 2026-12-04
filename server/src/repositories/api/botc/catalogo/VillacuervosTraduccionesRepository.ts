import { BaseVillacuervosRepository } from '@lasecta/backend-comun/repositories/api/BaseVillacuervosRepository';
import type { IFuenteTraduccionesRepository } from '../../../../interfaces/repositories/botc/catalogo/IFuenteTraduccionesRepository';
import type { PaqueteVillacuervosDto } from '@lasecta/backend-comun/dto/villacuervos/PaqueteVillacuervosDto';
import type { TraduccionVillacuervosDto } from '@lasecta/backend-comun/dto/villacuervos/TraduccionVillacuervosDto';
import type { IdiomaDto } from '../../../../dto/botc/catalogo/IdiomaDto';
import type { TraduccionPersonajeDto } from '../../../../dto/botc/catalogo/TraduccionPersonajeDto';
import type { Genero } from '../../../../models/botc/catalogo/Genero';
import { IDIOMA_ORIGINAL } from '../../../../models/botc/catalogo/Idioma';
import { normalizarIdPersonaje } from '../../../../models/botc/personajes/idPersonaje';

/**
 * Villacuervos da los idiomas en ISO 639-3 («spa»); el navegador y los lectores
 * de pantalla prefieren el código más corto de BCP 47 («es»).
 */
const CODIGOS_BCP47: Record<string, string> = {
  spa: 'es',
  cat: 'ca',
  eus: 'eu',
  glg: 'gl',
  ast: 'ast',
  prt: 'pt',
  por: 'pt',
  eng: 'en',
  fra: 'fr',
  ita: 'it',
  deu: 'de',
};

export function codigoIdioma(codigo: string | null): string {
  if (!codigo) return 'und';
  const c = codigo.trim().toLowerCase();
  return CODIGOS_BCP47[c] ?? c;
}

/** Un paquete de traducción de Villacuervos en nuestro modelo; null si no se puede usar. */
export function idiomaDesdeVillacuervos(p: PaqueteVillacuervosDto): IdiomaDto | null {
  if (!p.slug || p.slug === IDIOMA_ORIGINAL.id) return null;
  return {
    id: p.slug,
    nombre: p.name?.trim() || p.slug,
    codigo: codigoIdioma(p.language),
    tieneGeneros: !!p.has_genres,
  };
}

/** Villacuervos pone cadenas vacías en lo que no traduce: eso es «sin traducir». */
const texto = (t: string | null | undefined) => (t && t.trim() ? t.trim() : null);

/** Una traducción de Villacuervos en nuestro modelo; null si no traduce nada. */
export function traduccionDesdeVillacuervos(t: TraduccionVillacuervosDto): TraduccionPersonajeDto | null {
  const personajeId = normalizarIdPersonaje(t.role || '');
  if (!personajeId) return null;
  const traduccion: TraduccionPersonajeDto = {
    personajeId,
    nombre: texto(t.name),
    habilidad: texto(t.ability),
    recordatorios: texto(t.reminders),
    recordatoriosGlobales: texto(t.global_reminders),
    recordatorioPrimeraNoche: texto(t.first_night),
    recordatorioOtrasNoches: texto(t.other_nights),
  };
  const { personajeId: _, ...textos } = traduccion;
  return Object.values(textos).some((v) => v !== null) ? traduccion : null;
}

const GENEROS_VILLACUERVOS: Record<Genero, string> = { masculino: 'male', femenino: 'female' };

/** Villacuervos como fuente de traducciones: pide sus paquetes (sin caché) y los traduce a nuestro modelo. */
export class VillacuervosTraduccionesRepository extends BaseVillacuervosRepository implements IFuenteTraduccionesRepository {
  async obtenerIdiomas(): Promise<IdiomaDto[]> {
    const paquetes = await this.fetchTranslationPacks();
    return paquetes.map(idiomaDesdeVillacuervos).filter((i): i is IdiomaDto => i !== null);
  }

  async obtenerTraducciones(idiomaId: string, genero: Genero | null): Promise<TraduccionPersonajeDto[]> {
    // Tal cual lo da Villacuervos en ese género, nombres incluidos (sin
    // marked_genres): «Pitoniso» y «jugadores», o «Pitonisa» y «jugadoras».
    const traducciones = await this.fetchTranslationsBySlug(idiomaId, GENEROS_VILLACUERVOS[genero ?? 'masculino'], false);
    return traducciones.map(traduccionDesdeVillacuervos).filter((t): t is TraduccionPersonajeDto => t !== null);
  }
}
