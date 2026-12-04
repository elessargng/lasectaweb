import type { CuentaDto } from '../../../../dto/botc/cuentas/CuentaDto';

/** Las cuentas de la web (son suyas: Clocktower online solo las lee). */
export interface ICuentaRepository {
  /** Las cuentas con esos ids (las que existan). */
  perfiles(ids: readonly string[]): Promise<CuentaDto[]>;
}
