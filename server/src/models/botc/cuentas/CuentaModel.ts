import type { ICuentaRepository } from '../../../interfaces/repositories/botc/cuentas/ICuentaRepository';
import type { CuentaDto } from '../../../dto/botc/cuentas/CuentaDto';

/** Las cuentas de la web, como las ve Clocktower online. */
export class CuentaModel {
  constructor(private readonly cuentas: ICuentaRepository) {}

  /** Las cuentas con esos ids (las que existan), por id. */
  async varias(ids: readonly string[]): Promise<Map<string, CuentaDto>> {
    return new Map((await this.cuentas.perfiles(ids)).map((c) => [c.userId, c]));
  }

  /** La cuenta con ese id, o null si no existe. */
  async una(id: string): Promise<CuentaDto | null> {
    return (await this.cuentas.perfiles([id]))[0] ?? null;
  }

  /** Los roles de quien tiene ese token de la web, o null si no vale o su cuenta no existe. */
  roles(token: string): Promise<string[] | null> {
    return this.cuentas.roles(token);
  }
}
