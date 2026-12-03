import type { IPersonajeRepository } from '../../../interfaces/repositories/botc/catalogo/IPersonajeRepository';
import type { PersonajeDto } from '../../../dto/botc/catalogo/PersonajeDto';
import type { PersonajeGuardadoDto } from '../../../dto/botc/catalogo/PersonajeGuardadoDto';
import type { TipoPersonaje } from './TipoPersonaje';
import { sinDatosDeSincronizacion } from './iconos';
import { copiaVigente } from './sincronizaciones';

/** El catálogo de personajes: la copia local que se sincroniza con su fuente. */
export class PersonajeModel {
  constructor(private readonly personajes: IPersonajeRepository) {}

  /** Todos, sin los datos de la sincronización. */
  async catalogo(): Promise<PersonajeDto[]> {
    return (await this.personajes.listar()).map(sinDatosDeSincronizacion);
  }

  /** Todos, con de dónde salieron sus iconos y cuándo (para sincronizar). */
  guardados(): Promise<PersonajeGuardadoDto[]> {
    return this.personajes.listar();
  }

  porIds(ids: string[]): Promise<PersonajeDto[]> {
    return this.personajes.buscarPorIds(ids);
  }

  /** Los de una edición y de esos tipos, por id. */
  deEdicion(edicion: string, tipos: readonly TipoPersonaje[]): Promise<PersonajeDto[]> {
    return this.personajes.listarPorEdicion(edicion, tipos);
  }

  /** Si la copia se sincronizó hace `vigenciaMs` o menos (si no hay ninguno, no). */
  async vigente(vigenciaMs: number): Promise<boolean> {
    return copiaVigente(await this.personajes.ultimaSincronizacion(), vigenciaMs);
  }

  guardar(personaje: PersonajeGuardadoDto): Promise<void> {
    return this.personajes.guardar(personaje);
  }
}
