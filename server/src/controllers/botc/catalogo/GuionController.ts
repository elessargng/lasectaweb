import { Request, Response } from 'express';
import { GuionService } from '../../../services/botc/catalogo/GuionService';
import { Controlador, Get } from '@lasecta/backend-comun/controllers/rutas/decoradores';

/** Los guiones. Solo traduce HTTP ↔ servicio. */
@Controlador('/guiones')
export class GuionController {
  constructor(private guionService = new GuionService()) {}

  @Get('/predeterminados', {
    resumen: 'Los guiones que se pueden elegir sin cargar un archivo',
    respuesta: 'GuionPredeterminado[]',
  })
  predeterminados = (_req: Request, res: Response): void => {
    res.status(200).json(this.guionService.predeterminados());
  };
}
