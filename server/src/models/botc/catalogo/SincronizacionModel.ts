import type { ISincronizacionRepository } from '../../../interfaces/repositories/botc/catalogo/ISincronizacionRepository';
import type { EstadoSincronizacionDto } from '../../../dto/botc/catalogo/EstadoSincronizacionDto';
import type { IdSincronizacion } from './sincronizaciones';

/** Cómo ha ido cada sincronización del catálogo: cuándo se intentó, cuándo salió bien y por qué falló. */
export class SincronizacionModel {
  constructor(private readonly registro: ISincronizacionRepository) {}

  estados(): Promise<EstadoSincronizacionDto[]> {
    return this.registro.listar();
  }

  exito(id: IdSincronizacion, fecha: string): Promise<void> {
    return this.registro.registrarExito(id, fecha);
  }

  /** Un fallo no toca la fecha del último éxito. */
  fallo(id: IdSincronizacion, fecha: string, error: string): Promise<void> {
    return this.registro.registrarFallo(id, fecha, error);
  }
}
