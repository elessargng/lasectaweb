import type { PersonajeGuardadoDto } from '../../../../dto/botc/catalogo/PersonajeGuardadoDto';
import type { TipoPersonaje } from '../../../../models/botc/catalogo/TipoPersonaje';

/** El catálogo de personajes (la copia local). Solo guarda y lee: no sabe de dónde vienen. */
export interface IPersonajeRepository {
  listar(): Promise<PersonajeGuardadoDto[]>;
  buscarPorIds(ids: string[]): Promise<PersonajeGuardadoDto[]>;
  /** Los de esa edición y esos tipos, por id. */
  listarPorEdicion(edicion: string, tipos: readonly TipoPersonaje[]): Promise<PersonajeGuardadoDto[]>;
  /** Cuándo se sincronizó por última vez (el más reciente), o null si no hay ninguno. */
  ultimaSincronizacion(): Promise<Date | null>;
  /** Lo guarda, o lo actualiza si ya existe. */
  guardar(personaje: PersonajeGuardadoDto): Promise<void>;
}
