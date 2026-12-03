import type { EstadoSincronizacionDto } from '../../../../dto/botc/catalogo/EstadoSincronizacionDto';

/** Cómo fue la última sincronización de cada cosa con su fuente. Solo guarda y lee. */
export interface ISincronizacionRepository {
  listar(): Promise<EstadoSincronizacionDto[]>;
  registrarExito(id: string, fecha: string): Promise<void>;
  /** Un fallo no toca la fecha del último éxito. */
  registrarFallo(id: string, fecha: string, error: string): Promise<void>;
}
