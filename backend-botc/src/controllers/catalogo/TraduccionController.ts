import { Request, Response } from 'express';
import { TraduccionService } from '../../services/catalogo/TraduccionService';
import { Controlador, Get } from '@lasecta/backend-comun/controllers/rutas/decoradores';

/** Rutas HTTP de los idiomas de los personajes. Solo traduce HTTP ↔ servicio. */
@Controlador('/idiomas')
export class TraduccionController {
  constructor(private traduccionService = new TraduccionService()) {}

  /** GET /api/idiomas: los idiomas en los que se pueden ver los personajes. */
  @Get('/', { respuesta: 'IdiomaDto[]' })
  idiomas = async (_req: Request, res: Response): Promise<void> => {
    try {
      res.status(200).json(await this.traduccionService.disponibles());
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  };

  /**
   * GET /api/idiomas/:id/traducciones?genero=masculino|femenino: las
   * traducciones de los personajes a ese idioma (el género, en los que lo distinguen).
   */
  @Get('/:id/traducciones', { respuesta: 'TraduccionesDeIdiomaDto' })
  traducciones = async (req: Request, res: Response): Promise<void> => {
    try {
      const resultado = await this.traduccionService.deIdioma(String(req.params.id), req.query.genero);
      // Cambian como mucho una vez por semana
      if (resultado) res.set('Cache-Control', 'public, max-age=3600').status(200).json(resultado);
      else res.status(404).json({ error: 'Idioma no encontrado' });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  };
}
