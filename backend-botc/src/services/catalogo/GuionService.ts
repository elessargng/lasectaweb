import { DjinnRepository } from '../../repositories/sqlite/catalogo/DjinnRepository';
import { PersonajeRepository } from '../../repositories/sqlite/catalogo/PersonajeRepository';
import type { IDjinnRepository } from '../../interfaces/repositories/catalogo/IDjinnRepository';
import type { IPersonajeRepository } from '../../interfaces/repositories/catalogo/IPersonajeRepository';
import type { PersonajeDto } from '../../dto/catalogo/PersonajeDto';
import { PersonajeModel } from '../../models/catalogo/PersonajeModel';
import { ReglaDjinnModel } from '../../models/catalogo/ReglaDjinnModel';
import { GuionImportado } from '../../models/catalogo/GuionImportado';
import type { GuionPredeterminado } from '../../models/catalogo/GuionPredeterminado';
import { GuionResueltoDto } from '../../dto/catalogo/GuionResueltoDto';
import { PREDETERMINADOS, TIPOS_BASE, entradasDelPredeterminado, guionesPredeterminados, resolverGuion } from '../../models/catalogo/guiones';
import { GuionInvalidoError } from '../../models/catalogo/GuionInvalidoError';
import { leerGuionJson } from '../../models/catalogo/lectorGuionJson';

/**
 * Todo lo de los guiones: el catálogo de personajes, los guiones por defecto,
 * importar un guion (JSON) y resolverlo a sus personajes y su orden de noche.
 * Lee el catálogo y las reglas del Djinn de la copia local, nunca de fuera.
 */
export class GuionService {
  private readonly personajes: PersonajeModel;
  private readonly djinn: ReglaDjinnModel;

  constructor(
    personajes: IPersonajeRepository = new PersonajeRepository(),
    djinn: IDjinnRepository = new DjinnRepository(),
  ) {
    this.personajes = new PersonajeModel(personajes);
    this.djinn = new ReglaDjinnModel(djinn);
  }

  catalogo(): Promise<PersonajeDto[]> {
    return this.personajes.catalogo();
  }

  predeterminados(): GuionPredeterminado[] {
    return guionesPredeterminados();
  }

  /** Uno de los guiones por defecto, ya resuelto. */
  async guionPredeterminado(id: string): Promise<GuionResueltoDto> {
    const guion = PREDETERMINADOS.find((g) => g.id === id);
    if (!guion) throw new GuionInvalidoError('Ese guion no existe.');
    const encontrados = guion.personajes
      ? await this.personajes.porIds([...guion.personajes])
      : await this.personajes.deEdicion(guion.id, TIPOS_BASE);
    const entradas = entradasDelPredeterminado(guion, encontrados);
    if (entradas.length === 0) throw new GuionInvalidoError('Todavía no se han cargado los personajes. Prueba en un rato.');
    return this.resolver({ nombre: guion.nombre, autor: guion.autor, entradas, bootlegger: [], fondo: null }, guion.id);
  }

  /** Un guion importado de un JSON (formato del editor de guiones de BotC), ya resuelto. */
  async importar(contenido: unknown, nombreArchivo?: string): Promise<GuionResueltoDto> {
    const nombre = typeof nombreArchivo === 'string' ? nombreArchivo.replace(/\.json$/i, '') : undefined;
    return this.resolver(leerGuionJson(contenido, nombre));
  }

  /** Los personajes del guion con sus datos (catálogo o propios) y el orden de cada noche. */
  private async resolver(guion: GuionImportado, edicion: string | null = null): Promise<GuionResueltoDto> {
    const ids = guion.entradas.filter((e): e is string => typeof e === 'string');
    const delCatalogo = new Map((await this.personajes.porIds(ids)).map((p) => [p.id, p]));
    const catalogo = await this.personajes.catalogo();
    // Las reglas del Djinn: las de los pares de personajes que trae el guion
    const enGuion = [...new Set(guion.entradas.map((e) => (typeof e === 'string' ? e : e.id)))];
    const djinn = await this.djinn.entre(enGuion);
    return resolverGuion(guion, edicion, { delCatalogo, catalogo, djinn });
  }
}

