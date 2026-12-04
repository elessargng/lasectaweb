import type { BuscarRoles } from '@lasecta/backend-comun/controllers/middlewares/roles';
import { UserService } from '../../services/web/usuarios/UserService';

/** Los roles de la cuenta, de la base de datos (al momento: quitar un rol surte efecto enseguida). */
export const rolesWeb =
  (usuarios = new UserService()): BuscarRoles =>
  (req) =>
    usuarios.rolesDe(req.user!.id);
