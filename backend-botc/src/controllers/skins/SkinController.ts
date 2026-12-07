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
 * administración, crearlas, versionarlas, clonarlas, cambiarlas, borrarlas y subir sus archivos.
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
    resumen: 'Todas las skins, también las que no están publicadas, con lo suyo y lo heredado (solo administración)',
    respuesta: 'SkinGestionDto[]',
  })
  todas = async (_req: Request, res: Response): Promise<void> => {
    try {
      res.json(await this.skinService.todas());
    } catch (error) {
      responderError(res, error, 'No se pudieron cargar las skins.');
    }
  };

  @Get('/:id', { resumen: 'Una skin publicada, como la ve la sala', respuesta: 'SkinDto' })
  una = async (req: Request, res: Response): Promise<void> => {
    try {
      const skin = await this.skinService.publicada(String(req.params.id));
      if (skin) res.json(skin);
      else res.status(404).json({ error: 'Esa skin no existe.' });
    } catch (error) {
      responderError(res, error, 'No se pudo cargar la skin.');
    }
  };

  @Post('/', {
    sesion: 'obligatoria',
    rol: 'admin',
    resumen: 'Crea una skin sin publicar, que hereda de otra (por defecto, de la de serie) (solo administración)',
    respuesta: 'SkinGestionDto',
  })
  crear = async (req: Request, res: Response): Promise<void> => {
    try {
      res.status(201).json(await this.skinService.crear(req.body?.nombre, req.body?.definicion ?? {}, req.body?.hereda ?? undefined));
    } catch (error) {
      responderError(res, error, 'No se pudo crear la skin.');
    }
  };

  @Post('/:id/versionar', {
    sesion: 'obligatoria',
    rol: 'admin',
    resumen: 'Crea una skin que hereda de esa y no cambia nada todavía (solo administración)',
    respuesta: 'SkinGestionDto',
  })
  versionar = async (req: Request, res: Response): Promise<void> => {
    try {
      res.status(201).json(await this.skinService.versionar(String(req.params.id), req.body?.nombre));
    } catch (error) {
      responderError(res, error, 'No se pudo versionar la skin.');
    }
  };

  @Post('/:id/clonar', {
    sesion: 'obligatoria',
    rol: 'admin',
    resumen: 'Copia entera una skin (sus archivos y lo que cambia), sin publicar (solo administración)',
    respuesta: 'SkinGestionDto',
  })
  clonar = async (req: Request, res: Response): Promise<void> => {
    try {
      const skin = await this.skinService.clonar(String(req.params.id), req.body?.nombre);
      if (skin) res.status(201).json(skin);
      else res.status(404).json({ error: 'Esa skin no existe.' });
    } catch (error) {
      responderError(res, error, 'No se pudo clonar la skin.');
    }
  };

  @Post('/:id/archivos', {
    sesion: 'obligatoria',
    rol: 'admin',
    archivo: 'archivo',
    resumen: 'Sube un archivo para una skin: imagen, vídeo, sonido o fuente; se queda con su nombre al guardarla (solo administración)',
    respuesta: 'RecursoSkinDto',
  })
  subir = async (req: Request, res: Response): Promise<void> => {
    try {
      const recurso = await this.skinService.subirArchivo(String(req.params.id), req.file?.buffer);
      if (recurso) res.status(201).json(recurso);
      else res.status(404).json({ error: 'Esa skin no existe.' });
    } catch (error) {
      responderError(res, error, 'No se pudo guardar el archivo.');
    }
  };

  @Put('/:id', {
    sesion: 'obligatoria',
    rol: 'admin',
    resumen: 'Cambia el nombre, de quién hereda, lo que cambia o si está publicada (solo administración)',
    respuesta: 'SkinGestionDto',
  })
  cambiar = async (req: Request, res: Response): Promise<void> => {
    try {
      const skin = await this.skinService.cambiar(String(req.params.id), {
        nombre: req.body?.nombre,
        hereda: req.body?.hereda,
        definicion: req.body?.definicion,
        publicada: req.body?.publicada,
      });
      if (skin) res.json(skin);
      else res.status(404).json({ error: 'Esa skin no existe.' });
    } catch (error) {
      responderError(res, error, 'No se pudo guardar la skin.');
    }
  };

  @Delete('/:id', { sesion: 'obligatoria', rol: 'admin', resumen: 'Borra una skin del gestor, si no hereda ninguna de ella (solo administración)' })
  borrar = async (req: Request, res: Response): Promise<void> => {
    try {
      if (await this.skinService.borrar(String(req.params.id))) res.status(204).end();
      else res.status(404).json({ error: 'Esa skin no existe.' });
    } catch (error) {
      responderError(res, error, 'No se pudo borrar la skin.');
    }
  };
}
