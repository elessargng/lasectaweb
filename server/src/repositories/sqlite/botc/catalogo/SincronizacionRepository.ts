import { BaseBDRepository } from '../../../BaseBDRepository';
import type { ISincronizacionRepository } from '../../../../interfaces/repositories/botc/catalogo/ISincronizacionRepository';
import type { EstadoSincronizacionDto } from '../../../../dto/botc/catalogo/EstadoSincronizacionDto';

/** El estado de las sincronizaciones (tabla sincronizaciones). Solo guarda y lee. */
export class SincronizacionRepository extends BaseBDRepository implements ISincronizacionRepository {
  async listar(): Promise<EstadoSincronizacionDto[]> {
    return this.bd.todas<EstadoSincronizacionDto>('SELECT id, ultimoIntento, ultimoExito, error FROM sincronizaciones ORDER BY id');
  }

  async registrarExito(id: string, fecha: string): Promise<void> {
    await this.bd.ejecutar(
      `INSERT INTO sincronizaciones (id, ultimoIntento, ultimoExito, error) VALUES (?, ?, ?, NULL)
       ON CONFLICT(id) DO UPDATE SET ultimoIntento = excluded.ultimoIntento, ultimoExito = excluded.ultimoExito, error = NULL`,
      [id, fecha, fecha],
    );
  }

  /** Un fallo no toca la fecha del último éxito. */
  async registrarFallo(id: string, fecha: string, error: string): Promise<void> {
    await this.bd.ejecutar(
      `INSERT INTO sincronizaciones (id, ultimoIntento, ultimoExito, error) VALUES (?, ?, NULL, ?)
       ON CONFLICT(id) DO UPDATE SET ultimoIntento = excluded.ultimoIntento, error = excluded.error`,
      [id, fecha, error],
    );
  }
}
