import { Request, Response } from 'express';
import { EstadisticasService } from '../../../services/botc/estadisticas/EstadisticasService';
import { Controlador, Get } from '../../rutas/decoradores';

/** Lo público de cada usuario. */
@Controlador('/usuarios')
export class UsuarioController {
  constructor(private estadisticas = new EstadisticasService()) {}

  @Get('/:userId/perfil', {
    resumen: 'El perfil público de alguien: su nombre, su avatar y si sus estadísticas son públicas',
    respuesta: 'PerfilPublicoDto',
  })
  perfil = async (req: Request, res: Response): Promise<void> => {
    const perfil = await this.estadisticas.perfil(String(req.params.userId));
    if (!perfil) {
      res.status(404).json({ error: 'Esa persona no existe.' });
      return;
    }
    res.json(perfil);
  };
}
