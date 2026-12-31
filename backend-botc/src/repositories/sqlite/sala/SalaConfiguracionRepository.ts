import { BaseBDRepository } from '../../BaseBDRepository';
import type { ISalaConfiguracionRepository } from '../../../interfaces/repositories/sala/ISalaConfiguracionRepository';
import type { PerfilSalaDto } from '../../../dto/sala/PerfilSalaDto';
import { SalaConfiguracionConsultas } from './SalaConfiguracionConsultas';
import { SalaConfiguracionFilas, type FilaPerfil } from './SalaConfiguracionFilas';

/** La configuración de la sala de cada usuario: la que tiene puesta y sus perfiles con nombre. */
export class SalaConfiguracionRepository extends BaseBDRepository implements ISalaConfiguracionRepository {
  private readonly consultas = new SalaConfiguracionConsultas();
  private readonly filas = new SalaConfiguracionFilas();

  /** La configuración que tiene puesta el usuario, o null si nunca ha guardado. */
  async getActual(userId: string): Promise<unknown> {
    const fila = await this.unaDe<{ datos: string }>(this.consultas.actual(userId));
    return fila ? this.filas.datos(fila.datos) : null;
  }

  async setActual(userId: string, datos: string): Promise<void> {
    await this.ejecutar(this.consultas.guardarActual(userId, datos));
  }

  /** Sus perfiles, por nombre. */
  async listPerfiles(userId: string): Promise<PerfilSalaDto[]> {
    return (await this.todasDe<FilaPerfil>(this.consultas.perfiles(userId))).map((f) => this.filas.perfil(f));
  }

  async contarPerfiles(userId: string): Promise<number> {
    return (await this.unaDe<{ n: number }>(this.consultas.contarPerfiles(userId)))?.n ?? 0;
  }

  async existePerfil(userId: string, nombre: string): Promise<boolean> {
    return !!(await this.unaDe(this.consultas.perfil(userId, nombre)));
  }

  /** Guarda un perfil; si ya tiene uno con ese nombre (sin distinguir mayúsculas), lo sustituye. */
  async guardarPerfil(userId: string, nombre: string, datos: string): Promise<void> {
    await this.ejecutar(this.consultas.guardarPerfil(userId, nombre, datos));
  }

  /** Borra uno de sus perfiles. Devuelve false si no era suyo o no existía. */
  async borrarPerfil(userId: string, id: number): Promise<boolean> {
    return (await this.ejecutar(this.consultas.borrarPerfil(userId, id))).cambios > 0;
  }
}
