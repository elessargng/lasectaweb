import type { BuscarRoles } from '@lasecta/backend-comun/controllers/middlewares/roles';
import { UserService } from '../../services/web/usuarios/UserService';
import { CuentaService } from '../../services/botc/cuentas/CuentaService';

/** En la web, los roles de la cuenta, de la base de datos. */
export const rolesWeb =
  (usuarios = new UserService()): BuscarRoles =>
  (req) =>
    usuarios.rolesDe(req.user!.id);

/** En Clocktower online, los roles se piden a la web con el token de quien hace la petición. */
export const rolesBotc =
  (cuentas = new CuentaService()): BuscarRoles =>
  (req) =>
    cuentas.rolesDe(req.headers.authorization?.split(' ')[1] ?? '');
