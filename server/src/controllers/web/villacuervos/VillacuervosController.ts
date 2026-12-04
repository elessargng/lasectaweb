import { Request, Response } from 'express';
import { VillacuervosService } from '../../../services/web/villacuervos/VillacuervosService';
import { AuthRequest } from '@lasecta/backend-comun/controllers/middlewares/auth';
import { Controlador, Get, Patch, Post } from '@lasecta/backend-comun/controllers/rutas/decoradores';

@Controlador('/villacuervos')
export class VillacuervosController {
  constructor(private villacuervosService = new VillacuervosService()) {}

  @Get('/roles', { respuesta: 'RolVillacuervosDto[]' })
  getRoles = async (req: Request, res: Response): Promise<void> => {
    try {
      const roles = await this.villacuervosService.getRoles();
      res.status(200).json(roles);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  };

  @Get('/roles/:key', { respuesta: 'RolVillacuervosDto' })
  getRoleByKey = async (req: Request, res: Response): Promise<void> => {
    try {
      const { key } = req.params;
      const role = await this.villacuervosService.getRoleByKey(key as string);
      res.status(200).json(role);
    } catch (error: any) {
      res.status(404).json({ error: error.message });
    }
  };

  @Get('/jinxes', { respuesta: 'JinxVillacuervosDto[]' })
  getJinxes = async (req: Request, res: Response): Promise<void> => {
    try {
      const jinxes = await this.villacuervosService.getJinxes();
      res.status(200).json(jinxes);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  };

  @Get('/translations', { respuesta: 'PaqueteVillacuervosDto[]' })
  getTranslations = async (req: Request, res: Response): Promise<void> => {
    try {
      const packs = await this.villacuervosService.getTranslationPacks();
      res.status(200).json(packs);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  };

  @Get('/translations/:slug')
  getTranslationPack = async (req: Request, res: Response): Promise<void> => {
    try {
      const { slug } = req.params;
      const genre = req.query.genre as string | undefined;
      const markedGenres = req.query.marked_genres === 'false' ? false : true;

      const translations = await this.villacuervosService.getTranslationsBySlug(
        slug as string,
        genre,
        markedGenres
      );
      res.status(200).json(translations);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  };

  @Get('/plays/pending', { respuesta: 'PartidaPublicadaVillacuervosDto[]' })
  getPendingPlays = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const plays = await this.villacuervosService.getPendingPlays();
      res.status(200).json(plays);
    } catch (error: any) {
      const isForbidden = error.message.includes('Acceso denegado');
      res.status(isForbidden ? 403 : 400).json({ error: error.message });
    }
  };

  @Post('/plays', {
    sesion: 'obligatoria',
    resumen: 'Apuntar una partida (narradores y administración)',
    cuerpo: 'NuevaPartidaPublicadaVillacuervosDto',
    respuesta: 'PartidaPublicadaVillacuervosDto',
  })
  createPlay = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'No autorizado' });
        return;
      }
      const play = await this.villacuervosService.createPlay(req.user.id, req.body);
      res.status(201).json(play);
    } catch (error: any) {
      const isForbidden = error.message.includes('Acceso denegado');
      res.status(isForbidden ? 403 : 400).json({ error: error.message });
    }
  };

  @Patch('/plays/:playSlug', { sesion: 'obligatoria', cuerpo: 'CambiosPartidaVillacuervosDto', respuesta: 'PartidaPublicadaVillacuervosDto' })
  updatePlay = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'No autorizado' });
        return;
      }
      const { playSlug } = req.params;
      const play = await this.villacuervosService.updatePlay(req.user.id, playSlug as string, req.body);
      res.status(200).json(play);
    } catch (error: any) {
      const isForbidden = error.message.includes('Acceso denegado');
      res.status(isForbidden ? 403 : 400).json({ error: error.message });
    }
  };
}
