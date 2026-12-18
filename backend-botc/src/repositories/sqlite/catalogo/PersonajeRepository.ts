import { BaseBDRepository } from '../../BaseBDRepository';
import type { TipoPersonaje } from '../../../models/catalogo/TipoPersonaje';
import type { IPersonajeRepository } from '../../../interfaces/repositories/catalogo/IPersonajeRepository';
import type { PersonajeGuardadoDto } from '../../../dto/catalogo/PersonajeGuardadoDto';
import { PersonajeConsultas } from './PersonajeConsultas';
import { PersonajeFilas, type FilaPersonaje } from './PersonajeFilas';
import { SincronizadoFilas, type FilaUltima } from './SincronizadoFilas';
import type { Consulta } from '@lasecta/backend-comun/database/Consulta';

/**
 * El catálogo de personajes (tabla personajes). Solo guarda y lee: no sabe de
 * dónde vienen los datos ni cómo se sincronizan.
 */
export class PersonajeRepository extends BaseBDRepository implements IPersonajeRepository {
  private readonly consultas = new PersonajeConsultas();
  private readonly filas = new PersonajeFilas();
  private readonly sincronizado = new SincronizadoFilas();

  listar(): Promise<PersonajeGuardadoDto[]> {
    return this.personajes(this.consultas.todos());
  }

  async buscarPorIds(ids: string[]): Promise<PersonajeGuardadoDto[]> {
    return ids.length === 0 ? [] : this.personajes(this.consultas.conIds(ids));
  }

  listarPorEdicion(edicion: string, tipos: readonly TipoPersonaje[]): Promise<PersonajeGuardadoDto[]> {
    return this.personajes(this.consultas.deEdicion(edicion, tipos));
  }

  /** Cuándo se sincronizó por última vez (el más reciente), o null si no hay ninguno. */
  async ultimaSincronizacion(): Promise<Date | null> {
    return this.sincronizado.fecha(await this.unaDe<FilaUltima>(this.consultas.ultimaSincronizacion()));
  }

  /** Guarda un personaje (o lo actualiza si ya existe). */
  async guardar(personaje: PersonajeGuardadoDto): Promise<void> {
    await this.ejecutar(this.consultas.guardar(this.filas.aFila(personaje)));
  }

  private async personajes(consulta: Consulta): Promise<PersonajeGuardadoDto[]> {
    return (await this.todasDe<FilaPersonaje>(consulta)).map((f) => this.filas.aDto(f));
  }
}
