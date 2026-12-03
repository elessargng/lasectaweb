import type { PerfilSalaDto } from '../../../../dto/botc/sala/PerfilSalaDto';

/** La configuración de la sala de cada usuario: la que tiene puesta y sus perfiles con nombre. */
export interface ISalaConfiguracionRepository {
  /** La que tiene puesta, o null si nunca ha guardado. */
  getActual(userId: string): Promise<unknown>;
  setActual(userId: string, datos: string): Promise<void>;
  /** Sus perfiles, por nombre. */
  listPerfiles(userId: string): Promise<PerfilSalaDto[]>;
  contarPerfiles(userId: string): Promise<number>;
  existePerfil(userId: string, nombre: string): Promise<boolean>;
  /** Si ya tiene uno con ese nombre (sin distinguir mayúsculas), lo sustituye. */
  guardarPerfil(userId: string, nombre: string, datos: string): Promise<void>;
  /** false si no era suyo o no existía. */
  borrarPerfil(userId: string, id: number): Promise<boolean>;
}
