import { BaseBDRepository } from '../../BaseBDRepository';
import type { ISincronizacionRepository } from '../../../interfaces/repositories/catalogo/ISincronizacionRepository';
import type { EstadoSincronizacionDto } from '../../../dto/catalogo/EstadoSincronizacionDto';
import { SincronizacionConsultas } from './SincronizacionConsultas';

/** El estado de las sincronizaciones (tabla sincronizaciones). Solo guarda y lee. */
export class SincronizacionRepository extends BaseBDRepository implements ISincronizacionRepository {
  private readonly consultas = new SincronizacionConsultas();

  listar(): Promise<EstadoSincronizacionDto[]> {
    return this.todasDe<EstadoSincronizacionDto>(this.consultas.todas());
  }

  async registrarExito(id: string, fecha: string): Promise<void> {
    await this.ejecutar(this.consultas.exito(id, fecha));
  }

  /** Un fallo no toca la fecha del último éxito. */
  async registrarFallo(id: string, fecha: string, error: string): Promise<void> {
    await this.ejecutar(this.consultas.fallo(id, fecha, error));
  }
}
