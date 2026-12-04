import { Request, Response } from 'express';
import { SkinError, SkinService } from '../../services/skins/SkinService';
import { Controlador, Delete, Get, Post, Put } from '@lasecta/backend-comun/controllers/rutas/decoradores';

/** Si lo pedido no vale, un 400 con el motivo; si falla otra cosa, un 500 con `mensaje`. */
function responderError(res: Response, error: unknown, mensaje: string): void {
  if (error instanceof SkinError) res.status(400).json({ error: error.message });
  else res.status(500).json({ error: mensaje });
}

/**
 * Las skins de la sala de juego: el catálogo y cada una (para todos) y, para la
 * administración, crearlas, cambiarlas, borrarlas y subir sus archivos.
 */
@Controlador('/skins')
export class SkinController {
  constructor(private skinService = new SkinService()) {}

  @Get('/', { resumen: 'Las skins publicadas y la de temporada que toca hoy', respuesta: 'CatalogoSkinsDto' })
  catalogo = async (_req: Request, res: Response): Promise<void> => {
    try {
      res.json(await this.skinService.catalogo());
    } catch (error) {
      responderError(res, error, 'No se pudieron cargar las skins.');
    }
  };

  @Get('/gestion', {
    sesion: 'obligatoria',
    rol: 'admin',
    resumen: 'Todas las skins, también las que no están publicadas (solo administración)',
    respuesta: 'SkinDto[]',
  })
  todas = async (_req: Request, res: Response): Promise<void> => {
    try {
      res.json(await this.skinService.todas());
    } catch (error) {
      responderError(res, error, 'No se pudieron cargar las skins.');
    }
  };

  @Get('/:id', { resumen: 'Una skin publicada', respuesta: 'SkinDto' })
  una = async (req: Request, res: Response): Promise<void> => {
    try {
      const skin = await this.skinService.publicada(Number(req.params.id));
      if (skin) res.json(skin);
      else res.status(404).json({ error: 'Esa skin no existe.' });
    } catch (error) {
      responderError(res, error, 'No se pudo cargar la skin.');
    }
  };

  @Post('/', { sesion: 'obligatoria', rol: 'admin', resumen: 'Crea una skin, sin publicar (solo administración)', respuesta: 'SkinDto' })
  crear = async (req: Request, res: Response): Promise<void> => {
    try {
      res.status(201).json(await this.skinService.crear(req.body?.nombre, req.body?.definicion));
    } catch (error) {
      responderError(res, error, 'No se pudo crear la skin.');
    }
  };

  @Post('/recursos', {
    sesion: 'obligatoria',
    rol: 'admin',
    archivo: 'archivo',
    resumen: 'Sube un archivo para las skins: imagen, vídeo, sonido o fuente (solo administración)',
    respuesta: 'RecursoSkinDto',
  })
  subir = async (req: Request, res: Response): Promise<void> => {
    try {
      res.status(201).json(this.skinService.subirRecurso(req.file?.buffer));
    } catch (error) {
      responderError(res, error, 'No se pudo guardar el archivo.');
    }
  };

  @Put('/:id', {
    sesion: 'obligatoria',
    rol: 'admin',
    resumen: 'Cambia el nombre, la definición o si está publicada (solo administración)',
    respuesta: 'SkinDto',
  })
  cambiar = async (req: Request, res: Response): Promise<void> => {
    try {
      const skin = await this.skinService.cambiar(Number(req.params.id), {
        nombre: req.body?.nombre,
        definicion: req.body?.definicion,
        publicada: req.body?.publicada,
      });
      if (skin) res.json(skin);
      else res.status(404).json({ error: 'Esa skin no existe.' });
    } catch (error) {
      responderError(res, error, 'No se pudo guardar la skin.');
    }
  };

  @Delete('/:id', { sesion: 'obligatoria', rol: 'admin', resumen: 'Borra una skin y los archivos que solo usaba ella (solo administración)' })
  borrar = async (req: Request, res: Response): Promise<void> => {
    try {
      if (await this.skinService.borrar(Number(req.params.id))) res.status(204).end();
      else res.status(404).json({ error: 'Esa skin no existe.' });
    } catch (error) {
      responderError(res, error, 'No se pudo borrar la skin.');
    }
  };
}
