import { Request, Response } from 'express';
import { GuionService } from '../../../services/botc/catalogo/GuionService';
import { Controlador, Get } from '@lasecta/backend-comun/controllers/rutas/decoradores';

/** El catálogo de personajes (copia local sincronizada con Villacuervos). */
@Controlador('/personajes')
export class PersonajeController {
  constructor(private guionService = new GuionService()) {}

  @Get('/', { resumen: 'El catálogo de personajes (copia local sincronizada)', respuesta: 'PersonajeDto[]' })
  catalogo = async (_req: Request, res: Response): Promise<void> => {
    try {
      res.status(200).json(await this.guionService.catalogo());
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  };
}
