import { DjinnRepository } from '../../../repositories/sqlite/botc/catalogo/DjinnRepository';
import { PersonajeRepository } from '../../../repositories/sqlite/botc/catalogo/PersonajeRepository';
import type { IDjinnRepository } from '../../../interfaces/repositories/botc/catalogo/IDjinnRepository';
import type { IPersonajeRepository } from '../../../interfaces/repositories/botc/catalogo/IPersonajeRepository';
import type { PersonajeDto } from '../../../dto/botc/catalogo/PersonajeDto';
import { PersonajeModel } from '../../../models/botc/catalogo/PersonajeModel';
import { ReglaDjinnModel } from '../../../models/botc/catalogo/ReglaDjinnModel';
import { GuionImportado } from '../../../models/botc/catalogo/GuionImportado';
import type { GuionPredeterminado } from '../../../models/botc/catalogo/GuionPredeterminado';
import { GuionResuelto } from '../../../models/botc/catalogo/GuionResuelto';
import { PREDETERMINADOS, TIPOS_BASE, entradasDelPredeterminado, guionesPredeterminados, resolverGuion } from '../../../models/botc/catalogo/guiones';
import { GuionInvalidoError } from '../../../models/botc/catalogo/GuionInvalidoError';
import { leerGuionJson } from '../../../models/botc/catalogo/lectorGuionJson';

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
  async guionPredeterminado(id: string): Promise<GuionResuelto> {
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
  async importar(contenido: unknown, nombreArchivo?: string): Promise<GuionResuelto> {
    const nombre = typeof nombreArchivo === 'string' ? nombreArchivo.replace(/\.json$/i, '') : undefined;
    return this.resolver(leerGuionJson(contenido, nombre));
  }

  /** Los personajes del guion con sus datos (catálogo o propios) y el orden de cada noche. */
  private async resolver(guion: GuionImportado, edicion: string | null = null): Promise<GuionResuelto> {
    const ids = guion.entradas.filter((e): e is string => typeof e === 'string');
    const delCatalogo = new Map((await this.personajes.porIds(ids)).map((p) => [p.id, p]));
    const catalogo = await this.personajes.catalogo();
    // Las reglas del Djinn: las de los pares de personajes que trae el guion
    const enGuion = [...new Set(guion.entradas.map((e) => (typeof e === 'string' ? e : e.id)))];
    const djinn = await this.djinn.entre(enGuion);
    return resolverGuion(guion, edicion, { delCatalogo, catalogo, djinn });
  }
}

