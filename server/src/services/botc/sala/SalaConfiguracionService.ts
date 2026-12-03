import { MAX_PERFILES, nombreDePerfil, prepararConfiguracion } from '../../../models/botc/sala/configuracion';
import { ConfiguracionSalaModel } from '../../../models/botc/sala/ConfiguracionSalaModel';
import { SalaConfiguracionRepository } from '../../../repositories/sqlite/botc/sala/SalaConfiguracionRepository';
import type { ISalaConfiguracionRepository } from '../../../interfaces/repositories/botc/sala/ISalaConfiguracionRepository';
import type { PerfilSalaDto } from '../../../dto/botc/sala/PerfilSalaDto';

/** Lo que se pide no vale (el mensaje es para el usuario). */
export class ConfiguracionError extends Error {}

/**
 * La configuración de la sala de cada usuario: la que tiene puesta y sus perfiles
 * con nombre (ver models/botc/sala/configuracion: qué se guarda y cuánto).
 */
export class SalaConfiguracionService {
  private readonly configuracion: ConfiguracionSalaModel;

  constructor(repositorio: ISalaConfiguracionRepository = new SalaConfiguracionRepository()) {
    this.configuracion = new ConfiguracionSalaModel(repositorio);
  }

  /** La configuración actual (null si nunca ha guardado) y sus perfiles. */
  async obtener(userId: string): Promise<{ actual: unknown; perfiles: PerfilSalaDto[] }> {
    const [actual, perfiles] = await Promise.all([this.configuracion.actual(userId), this.configuracion.perfiles(userId)]);
    return { actual, perfiles };
  }

  async guardarActual(userId: string, datos: unknown): Promise<void> {
    const preparada = prepararConfiguracion(datos);
    if ('error' in preparada) throw new ConfiguracionError(preparada.error);
    await this.configuracion.ponerActual(userId, preparada.json);
  }

  /** Guarda un perfil (si ya tiene uno con ese nombre, lo sustituye): sus perfiles. */
  async guardarPerfil(userId: string, nombre: unknown, datos: unknown): Promise<PerfilSalaDto[]> {
    const limpio = nombreDePerfil(nombre);
    if ('error' in limpio) throw new ConfiguracionError(limpio.error);
    const preparada = prepararConfiguracion(datos, { perfil: true });
    if ('error' in preparada) throw new ConfiguracionError(preparada.error);
    const nuevo = !(await this.configuracion.tienePerfil(userId, limpio.nombre));
    if (nuevo && (await this.configuracion.cuantosPerfiles(userId)) >= MAX_PERFILES) {
      throw new ConfiguracionError(`Puedes tener como mucho ${MAX_PERFILES} perfiles. Borra alguno antes.`);
    }
    await this.configuracion.guardarPerfil(userId, limpio.nombre, preparada.json);
    return this.configuracion.perfiles(userId);
  }

  /** Borra uno de sus perfiles: sus perfiles, o null si no existe (o no es suyo). */
  async borrarPerfil(userId: string, id: number): Promise<PerfilSalaDto[] | null> {
    if (!Number.isInteger(id) || !(await this.configuracion.borrarPerfil(userId, id))) return null;
    return this.configuracion.perfiles(userId);
  }
}
