import { Request, Response } from 'express';
import { RitualService } from '../../services/rituales/RitualService';
import { FotosRitual } from '../../services/rituales/FotosRitual';
import { AuthRequest } from '@lasecta/backend-comun/controllers/middlewares/auth';
import { Controlador, Delete, Get, Patch, Post, Put } from '@lasecta/backend-comun/controllers/rutas/decoradores';

function ritualId(req: Request | AuthRequest): string {
  const raw = (req.params as Record<string, string | string[]>).id;
  return Array.isArray(raw) ? raw[0] : raw;
}

function photoId(req: Request): string {
  const raw = (req.params as Record<string, string | string[]>).photoId;
  return Array.isArray(raw) ? raw[0] : raw;
}

function signupUserId(req: Request): string {
  const raw = (req.params as Record<string, string | string[]>).userId;
  return Array.isArray(raw) ? raw[0] : raw;
}

function errorStatus(message: string): number {
  if (message.includes('Acceso denegado')) return 403;
  if (message.includes('no existe')) return 404;
  return 400;
}

@Controlador('/rituals')
export class RitualController {
  constructor(
    private ritualService = new RitualService(),
    private fotos = new FotosRitual()
  ) {}

  /** Con sesión o sin ella: con sesión llegan también las fotos privadas propias. */
  @Get('/', {
    sesion: 'opcional',
    resumen: 'Los rituales entre dos fechas (from y to; 120 días como mucho). La agenda es pública',
    respuesta: 'RitualDto[]',
  })
  list = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const from = typeof req.query.from === 'string' ? req.query.from : '';
      const to = typeof req.query.to === 'string' ? req.query.to : '';
      res.json(await this.ritualService.listBetween(from, to, req.user?.id));
    } catch (error: any) {
      res.status(400).json({ error: error.message ?? 'No se pudo cargar la agenda.' });
    }
  };

  @Get('/storytellers', { sesion: 'obligatoria' })
  listStorytellers = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'No autorizado.' });
        return;
      }
      res.json(await this.ritualService.listStorytellers(req.user.id));
    } catch (error: any) {
      res.status(errorStatus(error.message)).json({ error: error.message });
    }
  };

  /** Las fotos de los eventos, en una línea de tiempo: las públicas y las privadas de quien la pide. */
  @Get('/photos', { sesion: 'opcional', respuesta: 'RitualDto[]' })
  photoTimeline = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      res.json(await this.fotos.lineaDeTiempo(req.user?.id));
    } catch (error: any) {
      res.status(500).json({ error: error.message ?? 'No se pudieron cargar las fotos.' });
    }
  };

  /** Cualquier persona registrada sube fotos a un evento o partida presencial (en una serie, a una repetición). */
  @Post('/:id/photos', {
    sesion: 'obligatoria',
    resumen: 'Subir fotos de un evento o partida presencial (cualquier persona registrada; en una serie, con occurrence)',
    respuesta: 'RitualDto',
  })
  uploadPhotos = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'No autorizado.' });
        return;
      }
      await this.fotos.subir(req.user.id, ritualId(req), req.body?.photos, req.body?.occurrence);
      res.status(201).json(await this.ritualService.getById(ritualId(req), req.user.id));
    } catch (error: any) {
      res.status(errorStatus(error.message)).json({ error: error.message });
    }
  };

  /** Quien subió una foto la hace pública o privada. */
  @Patch('/:id/photos/:photoId', { sesion: 'obligatoria', respuesta: 'RitualDto' })
  updatePhoto = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'No autorizado.' });
        return;
      }
      await this.fotos.cambiarVisibilidad(req.user.id, ritualId(req), photoId(req), req.body?.public);
      res.json(await this.ritualService.getById(ritualId(req), req.user.id));
    } catch (error: any) {
      res.status(errorStatus(error.message)).json({ error: error.message });
    }
  };

  /** Quien subió una foto la borra (o un narrador o administrador). */
  @Delete('/:id/photos/:photoId', { sesion: 'obligatoria', respuesta: 'RitualDto' })
  deletePhoto = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'No autorizado.' });
        return;
      }
      await this.fotos.borrar(req.user.id, ritualId(req), photoId(req));
      res.json(await this.ritualService.getById(ritualId(req), req.user.id));
    } catch (error: any) {
      res.status(errorStatus(error.message)).json({ error: error.message });
    }
  };

  @Get('/:id', { sesion: 'opcional', respuesta: 'RitualDto' })
  get = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const ritual = await this.ritualService.getById(ritualId(req), req.user?.id);
      if (!ritual) {
        res.status(404).json({ error: 'El ritual no existe.' });
        return;
      }
      res.json(ritual);
    } catch (error: any) {
      res.status(500).json({ error: error.message ?? 'No se pudo obtener el ritual.' });
    }
  };

  @Post('/', { sesion: 'obligatoria', resumen: 'Convocar un ritual (cualquier persona registrada)', respuesta: 'RitualDto' })
  create = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'No autorizado.' });
        return;
      }
      res.status(201).json(await this.ritualService.create(req.user.id, req.body));
    } catch (error: any) {
      res.status(errorStatus(error.message)).json({ error: error.message });
    }
  };

  @Put('/:id', { sesion: 'obligatoria', respuesta: 'RitualDto' })
  update = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'No autorizado.' });
        return;
      }
      res.json(await this.ritualService.update(req.user.id, ritualId(req), req.body));
    } catch (error: any) {
      res.status(errorStatus(error.message)).json({ error: error.message });
    }
  };

  /** Cualquier persona registrada puede apuntarse a una partida de La Secta. */
  @Post('/:id/signups', {
    sesion: 'obligatoria',
    resumen: 'Apuntarse (cualquier persona registrada)',
    respuesta: 'RitualDto',
  })
  signUp = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'No autorizado.' });
        return;
      }
      res.status(201).json(await this.ritualService.signUp(req.user.id, ritualId(req), req.body?.occurrence));
    } catch (error: any) {
      res.status(errorStatus(error.message)).json({ error: error.message });
    }
  };

  @Delete('/:id/signups', { sesion: 'obligatoria', resumen: 'Desapuntarse', respuesta: 'RitualDto' })
  leave = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'No autorizado.' });
        return;
      }
      res.json(await this.ritualService.leave(req.user.id, ritualId(req), req.query.occurrence));
    } catch (error: any) {
      res.status(errorStatus(error.message)).json({ error: error.message });
    }
  };

  /** Quien organiza un evento gestionado acepta una inscripción, o inscribe a alguien que no la pidió. */
  @Put('/:id/signups/:userId', {
    sesion: 'obligatoria',
    resumen: 'Aceptar una inscripción o inscribir a alguien (quien organiza el evento gestionado)',
    respuesta: 'RitualDto',
  })
  acceptSignup = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'No autorizado.' });
        return;
      }
      res.json(await this.ritualService.acceptSignup(req.user.id, ritualId(req), signupUserId(req)));
    } catch (error: any) {
      res.status(errorStatus(error.message)).json({ error: error.message });
    }
  };

  /** Quien organiza un evento gestionado rechaza una solicitud o quita una inscripción. */
  @Delete('/:id/signups/:userId', {
    sesion: 'obligatoria',
    resumen: 'Rechazar una solicitud o quitar una inscripción (quien organiza el evento gestionado)',
    respuesta: 'RitualDto',
  })
  removeSignup = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'No autorizado.' });
        return;
      }
      res.json(await this.ritualService.removeSignup(req.user.id, ritualId(req), signupUserId(req)));
    } catch (error: any) {
      res.status(errorStatus(error.message)).json({ error: error.message });
    }
  };

  /** A quién puede inscribir quien organiza un evento gestionado. */
  @Get('/:id/signups/candidates', {
    sesion: 'obligatoria',
    resumen: 'A quién puede inscribir quien organiza el evento gestionado',
    respuesta: 'RitualSignupCandidateDto[]',
  })
  listSignupCandidates = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'No autorizado.' });
        return;
      }
      res.json(await this.ritualService.listSignupCandidates(req.user.id, ritualId(req)));
    } catch (error: any) {
      res.status(errorStatus(error.message)).json({ error: error.message });
    }
  };

  @Delete('/:id', { sesion: 'obligatoria' })
  delete = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'No autorizado.' });
        return;
      }
      await this.ritualService.delete(req.user.id, ritualId(req));
      res.status(204).end();
    } catch (error: any) {
      res.status(errorStatus(error.message)).json({ error: error.message });
    }
  };
}
