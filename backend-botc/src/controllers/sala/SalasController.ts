import { Response } from 'express';
import { AuthRequest } from '@lasecta/backend-comun/controllers/middlewares/auth';
import { Controlador, Get, Post } from '@lasecta/backend-comun/controllers/rutas/decoradores';
import { SalasError, type SalaAbierta, type SalasService } from '../../services/sala/SalasService';

/** Si la sala no se puede crear, un 400 (el nombre no vale) o un 409 (no cabe) con el motivo; si falla otra cosa, un 500. */
function responderError(res: Response, error: unknown): void {
  if (error instanceof SalasError) res.status(error.motivo === 'invalido' ? 400 : 409).json({ error: error.message });
  else res.status(500).json({ error: 'No se pudo crear la sala.' });
}

/** Las salas de juego abiertas: la lista (para elegir en cuál entrar) y crear una. */
@Controlador('/salas')
export class SalasController {
  constructor(private readonly salasService: SalasService<SalaAbierta>) {}

  /** Las salas abiertas, con lo que se ve de cada una desde fuera. */
  @Get('/', { respuesta: 'SalaResumenDto[]', resumen: 'Las salas de juego abiertas' })
  lista = async (_req: AuthRequest, res: Response): Promise<void> => {
    res.json(this.salasService.resumenes());
  };

  /** Crea una sala: su nombre es el final de su enlace (/botc/nombre). */
  @Post('/', { sesion: 'obligatoria', cuerpo: 'SalaNuevaDto', respuesta: 'SalaResumenDto', resumen: 'Crea una sala de juego' })
  crear = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      res.status(201).json(await this.salasService.crear(req.body?.nombre, req.user!.id));
    } catch (error) {
      responderError(res, error);
    }
  };
}
