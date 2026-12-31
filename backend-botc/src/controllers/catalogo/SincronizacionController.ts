import { Request, Response } from 'express';
import { SincronizacionCatalogoService } from '../../services/catalogo/SincronizacionCatalogoService';
import { Controlador, Get } from '@lasecta/backend-comun/controllers/rutas/decoradores';

/** Rutas HTTP del estado de las sincronizaciones con fuentes externas. Solo traduce HTTP ↔ servicio. */
@Controlador('/admin')
export class SincronizacionController {
  constructor(private catalogo = new SincronizacionCatalogoService()) {}

  @Get('/sincronizaciones', {
    sesion: 'obligatoria',
    rol: 'admin',
    resumen: 'Cómo fue la última sincronización de cada fuente (solo administración)',
    respuesta: 'EstadoSincronizacionVisibleDto[]',
  })
  estado = async (_req: Request, res: Response): Promise<void> => {
    try {
      res.status(200).json(await this.catalogo.estado());
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  };
}
