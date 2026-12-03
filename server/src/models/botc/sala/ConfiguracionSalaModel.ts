import type { ISalaConfiguracionRepository } from '../../../interfaces/repositories/botc/sala/ISalaConfiguracionRepository';
import type { PerfilSalaDto } from '../../../dto/botc/sala/PerfilSalaDto';

/**
 * La configuración de la sala de cada usuario: la que tiene puesta y sus perfiles
 * con nombre. Lo que se guarda llega ya preparado (ver configuracion.ts).
 */
export class ConfiguracionSalaModel {
  constructor(private readonly configuracion: ISalaConfiguracionRepository) {}

  /** La que tiene puesta, o null si nunca ha guardado. */
  actual(userId: string): Promise<unknown> {
    return this.configuracion.getActual(userId);
  }

  ponerActual(userId: string, json: string): Promise<void> {
    return this.configuracion.setActual(userId, json);
  }

  /** Sus perfiles, por nombre. */
  perfiles(userId: string): Promise<PerfilSalaDto[]> {
    return this.configuracion.listPerfiles(userId);
  }

  cuantosPerfiles(userId: string): Promise<number> {
    return this.configuracion.contarPerfiles(userId);
  }

  tienePerfil(userId: string, nombre: string): Promise<boolean> {
    return this.configuracion.existePerfil(userId, nombre);
  }

  /** Si ya tiene uno con ese nombre, lo sustituye. */
  guardarPerfil(userId: string, nombre: string, json: string): Promise<void> {
    return this.configuracion.guardarPerfil(userId, nombre, json);
  }

  /** false si no era suyo o no existía. */
  borrarPerfil(userId: string, id: number): Promise<boolean> {
    return this.configuracion.borrarPerfil(userId, id);
  }
}
