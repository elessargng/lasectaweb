import { CuentaRepository } from '../../../repositories/api/botc/cuentas/CuentaRepository';
import type { ICuentaRepository } from '../../../interfaces/repositories/botc/cuentas/ICuentaRepository';
import { CuentaModel } from '../../../models/botc/cuentas/CuentaModel';

/** Las cuentas de la web, que Clocktower online lee de su API. */
export class CuentaService {
  private readonly cuentas: CuentaModel;

  constructor(cuentas: ICuentaRepository = new CuentaRepository()) {
    this.cuentas = new CuentaModel(cuentas);
  }

  /** Los roles de quien tiene ese token de la web, o null si no vale o su cuenta no existe. */
  rolesDe(token: string): Promise<string[] | null> {
    return this.cuentas.roles(token);
  }
}
