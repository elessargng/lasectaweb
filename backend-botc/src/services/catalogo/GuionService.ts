import { PersonajeRepository } from '../../repositories/sqlite/catalogo/PersonajeRepository';
import type { IPersonajeRepository } from '../../interfaces/repositories/catalogo/IPersonajeRepository';
import type { PersonajeDto } from '../../dto/catalogo/PersonajeDto';
import { PersonajeModel } from '../../models/catalogo/PersonajeModel';
import type { GuionPredeterminado } from '../../models/catalogo/GuionPredeterminado';
import { guionesPredeterminados } from '../../models/catalogo/guiones';

/**
 * Lo de los guiones que se consulta por la API: el catálogo de personajes (de la
 * copia local, nunca de fuera) y los guiones por defecto. Cargar un guion en una
 * sala y resolverlo es de la sala (ver ResolutorGuiones).
 */
export class GuionService {
  private readonly personajes: PersonajeModel;

  constructor(personajes: IPersonajeRepository = new PersonajeRepository()) {
    this.personajes = new PersonajeModel(personajes);
  }

  catalogo(): Promise<PersonajeDto[]> {
    return this.personajes.catalogo();
  }

  predeterminados(): GuionPredeterminado[] {
    return guionesPredeterminados();
  }
}
