import { Request, Response } from 'express';
import { UserService } from '../../../services/web/usuarios/UserService';
import { Controlador, Get } from '@lasecta/backend-comun/controllers/rutas/decoradores';

/** Lo público de cada usuario. */
@Controlador('/usuarios')
export class UsuarioController {
  constructor(private usuarios = new UserService()) {}

  @Get('/perfiles', {
    resumen: 'Los perfiles públicos de varias cuentas (?ids=a,b,c; como mucho 200): las que existan',
    respuesta: 'PerfilPublicoDto[]',
  })
  perfiles = async (req: Request, res: Response): Promise<void> => {
    res.json(await this.usuarios.perfilesPublicos(req.query.ids));
  };

  @Get('/:userId/perfil', {
    resumen: 'El perfil público de alguien: su nombre, su avatar y si sus estadísticas son públicas',
    respuesta: 'PerfilPublicoDto',
  })
  perfil = async (req: Request, res: Response): Promise<void> => {
    const perfil = await this.usuarios.perfilPublico(String(req.params.userId));
    if (!perfil) {
      res.status(404).json({ error: 'Esa persona no existe.' });
      return;
    }
    res.json(perfil);
  };
}
