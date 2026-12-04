import type { BuscarRoles } from '@lasecta/backend-comun/controllers/middlewares/roles';
import { CuentaService } from '../../services/cuentas/CuentaService';

/** Los roles se piden a la web con el token de quien hace la petición (al momento: quitar un rol surte efecto enseguida). */
export const rolesBotc =
  (cuentas = new CuentaService()): BuscarRoles =>
  (req) =>
    cuentas.rolesDe(req.headers.authorization?.split(' ')[1] ?? '');
