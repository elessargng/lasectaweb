import { Response } from 'express';
import { AuthRequest } from '@lasecta/backend-comun/controllers/middlewares/auth';
import { EstadisticasService } from '../../../services/botc/estadisticas/EstadisticasService';
import { Controlador, Get } from '@lasecta/backend-comun/controllers/rutas/decoradores';

/** Estadísticas de las partidas de la sala (se guardan al revelar el grimorio). */
@Controlador('/estadisticas')
export class EstadisticasController {
  constructor(private service = new EstadisticasService()) {}

  @Get('/mias', { sesion: 'obligatoria', resumen: 'Las del usuario de la sesión', respuesta: 'ResumenEstadisticasDto' })
  mias = async (req: AuthRequest, res: Response): Promise<void> => {
    const resumen = await this.service.resumen(req.user!.id, req.user!.id);
    if (!resumen) {
      res.status(404).json({ error: 'No se encuentra tu cuenta.' });
      return;
    }
    res.json(resumen);
  };

  @Get('/:userId', {
    sesion: 'opcional',
    resumen: 'Las de otro (si las tiene públicas; las propias, siempre)',
    respuesta: 'ResumenEstadisticasDto',
  })
  deUsuario = async (req: AuthRequest, res: Response): Promise<void> => {
    const resumen = await this.service.resumen(String(req.params.userId), req.user?.id ?? null);
    if (!resumen) {
      res.status(404).json({ error: 'Estas estadísticas no existen o son privadas.' });
      return;
    }
    res.json(resumen);
  };

  @Get('/:userId/historial', {
    sesion: 'opcional',
    resumen: 'El historial de partidas de alguien (las propias, siempre; las de otro, si son públicas)',
    respuesta: 'HistorialPartidasDto',
  })
  historial = async (req: AuthRequest, res: Response): Promise<void> => {
    const historial = await this.service.historial(String(req.params.userId), req.user?.id ?? null);
    if (!historial) {
      res.status(404).json({ error: 'Este historial no existe o es privado.' });
      return;
    }
    res.json(historial);
  };

  @Get('/', { resumen: 'Quienes tienen sus estadísticas públicas', respuesta: 'JugadorPublicoDto[]' })
  publicos = async (_req: AuthRequest, res: Response): Promise<void> => {
    res.json(await this.service.publicos());
  };
}
