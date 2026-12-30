import { leerConfigPersonajes } from '../../config/personajes';
import type { IDjinnRepository } from '../../interfaces/repositories/catalogo/IDjinnRepository';
import type { IFuenteDjinnRepository } from '../../interfaces/repositories/catalogo/IFuenteDjinnRepository';
import type { IFuentePersonajesRepository } from '../../interfaces/repositories/catalogo/IFuentePersonajesRepository';
import type { IFuenteTraduccionesRepository } from '../../interfaces/repositories/catalogo/IFuenteTraduccionesRepository';
import type { IIconoPersonajeRepository } from '../../interfaces/repositories/catalogo/IIconoPersonajeRepository';
import type { IIdiomaRepository } from '../../interfaces/repositories/catalogo/IIdiomaRepository';
import type { IPersonajeRepository } from '../../interfaces/repositories/catalogo/IPersonajeRepository';
import type { ISincronizacionRepository } from '../../interfaces/repositories/catalogo/ISincronizacionRepository';
import type { ITraduccionRepository } from '../../interfaces/repositories/catalogo/ITraduccionRepository';
import { FuenteDjinnModel } from '../../models/catalogo/FuenteDjinnModel';
import { FuentePersonajesModel } from '../../models/catalogo/FuentePersonajesModel';
import { FuenteTraduccionesModel } from '../../models/catalogo/FuenteTraduccionesModel';
import { IconoPersonajeModel } from '../../models/catalogo/IconoPersonajeModel';
import { SincronizacionModel } from '../../models/catalogo/SincronizacionModel';
import { PersonajeModel } from '../../models/catalogo/PersonajeModel';
import { ReglaDjinnModel } from '../../models/catalogo/ReglaDjinnModel';
import { TraduccionModel } from '../../models/catalogo/TraduccionModel';
import { VillacuervosDjinnRepository } from '../../repositories/api/catalogo/VillacuervosDjinnRepository';
import { VillacuervosPersonajesRepository } from '../../repositories/api/catalogo/VillacuervosPersonajesRepository';
import { VillacuervosTraduccionesRepository } from '../../repositories/api/catalogo/VillacuervosTraduccionesRepository';
import { IconoPersonajeDiscoRepository } from '../../repositories/disco/catalogo/IconoPersonajeRepository';
import { SincronizacionRepository } from '../../repositories/sqlite/catalogo/SincronizacionRepository';
import { DjinnRepository } from '../../repositories/sqlite/catalogo/DjinnRepository';
import { IdiomaRepository } from '../../repositories/sqlite/catalogo/IdiomaRepository';
import { PersonajeRepository } from '../../repositories/sqlite/catalogo/PersonajeRepository';
import { TraduccionRepository } from '../../repositories/sqlite/catalogo/TraduccionRepository';

/**
 * Lo que la sincronización del catálogo puede recibir en lugar de lo de verdad (en
 * los tests, falsos): las fuentes, las copias locales, el registro y los tiempos.
 */
export interface PiezasSincronizacion {
  fuentePersonajes?: IFuentePersonajesRepository;
  fuenteTraducciones?: IFuenteTraduccionesRepository;
  fuenteDjinn?: IFuenteDjinnRepository;
  personajes?: IPersonajeRepository;
  iconos?: IIconoPersonajeRepository;
  idiomas?: IIdiomaRepository;
  traducciones?: ITraduccionRepository;
  djinn?: IDjinnRepository;
  registro?: ISincronizacionRepository;
  /** Tiempo tras el que una copia se considera caducada. */
  vigenciaMs?: number;
  /** Pausa entre peticiones a la fuente de las traducciones (para no cargarla). */
  pausaEntrePeticionesMs?: number;
}

/** De dónde se copia cada cosa (por defecto, de Villacuervos). */
export function fuentesDe(p: PiezasSincronizacion) {
  return {
    personajes: new FuentePersonajesModel(p.fuentePersonajes ?? new VillacuervosPersonajesRepository()),
    traducciones: new FuenteTraduccionesModel(p.fuenteTraducciones ?? new VillacuervosTraduccionesRepository()),
    djinn: new FuenteDjinnModel(p.fuenteDjinn ?? new VillacuervosDjinnRepository()),
  };
}

/**
 * La copia local de cada cosa, por su sincronización (por defecto, en la base de
 * datos), los iconos copiados (en disco) y cómo ha ido cada sincronización.
 */
export function copiasDe(p: PiezasSincronizacion) {
  return {
    iconos: new IconoPersonajeModel(p.iconos ?? new IconoPersonajeDiscoRepository()),
    estados: new SincronizacionModel(p.registro ?? new SincronizacionRepository()),
    personajes: new PersonajeModel(p.personajes ?? new PersonajeRepository()),
    traducciones: new TraduccionModel(p.idiomas ?? new IdiomaRepository(), p.traducciones ?? new TraduccionRepository()),
    djinn: new ReglaDjinnModel(p.djinn ?? new DjinnRepository()),
  };
}

/** La vigencia de las copias y la pausa entre peticiones (por defecto, las de config/personajes). */
export function tiemposDe(p: PiezasSincronizacion): { vigenciaMs: number; pausaMs: number } {
  const config = leerConfigPersonajes();
  return { vigenciaMs: p.vigenciaMs ?? config.vigenciaMs, pausaMs: p.pausaEntrePeticionesMs ?? config.pausaEntrePeticionesMs };
}
