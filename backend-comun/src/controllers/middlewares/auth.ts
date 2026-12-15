import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { leerConfigAuth, type ConfigAuth } from '../../config/auth';

export interface AuthRequest extends Request {
  user?: {
    id: string;
    username: string;
  };
  file?: any;
}

/** Quien tiene sesión: lo que lleva el token de la web. */
type UsuarioSesion = { id: string; username: string };

// 401 (no 403) y un código propio: el cliente los usa para dar la sesión por
// cerrada, y no confundirlo con un «no tienes permisos».
const SIN_SESION = { error: 'Necesitas iniciar sesión para hacer esto.', code: 'NO_SESSION' };
const CADUCADA = { error: 'Tu sesión ha caducado. Vuelve a iniciar sesión.', code: 'SESSION_EXPIRED' };

/**
 * Las sesiones de la web: tokens JWT firmados con el secreto de la configuración.
 * Dice quién es el usuario de un token y pone el de la petición en req.user.
 */
export class SesionJwt {
  constructor(private readonly config: ConfigAuth = leerConfigAuth()) {}

  /** El usuario de un token, o null si está caducado o es falso. */
  usuario(token: string): UsuarioSesion | null {
    const datos = this.verificar(token);
    const valido = typeof datos?.username === 'string' && typeof datos?.id === 'string';
    return valido ? { id: datos.id, username: datos.username } : null;
  }

  /** Exige sesión: sin token, o con uno caducado o falso, contesta 401. */
  obligatoria(req: AuthRequest, res: Response, next: NextFunction): void {
    if (!req.headers.authorization) return void res.status(401).json(SIN_SESION);
    const datos = this.verificar(req.headers.authorization.split(' ')[1]);
    if (!datos) return void res.status(401).json(CADUCADA);
    req.user = datos as AuthRequest['user'];
    next();
  }

  /** Si trae un token válido (en la cabecera o en ?token=), pone su usuario; si no, sigue sin él. */
  opcional(req: AuthRequest, _res: Response, next: NextFunction): void {
    const token = req.headers.authorization ? req.headers.authorization.split(' ')[1] : (req.query.token as string | undefined);
    const datos = token ? this.verificar(token) : null;
    if (datos) req.user = datos as AuthRequest['user'];
    next();
  }

  /** Lo que lleva un token, o null si está caducado o es falso. */
  private verificar(token: string | undefined): jwt.JwtPayload | null {
    try {
      const datos = jwt.verify(token ?? '', this.config.secreto);
      return typeof datos === 'object' ? datos : null;
    } catch {
      return null;
    }
  }
}

let compartida: SesionJwt | null = null;

/** La del servidor: se crea al usarla por primera vez (con el .env ya cargado). */
const sesion = (): SesionJwt => (compartida ??= new SesionJwt());

/** El usuario de un token de la web, o null si está caducado o es falso. */
export const usuarioDelToken = (token: string): UsuarioSesion | null => sesion().usuario(token);

/** Intermediario de las rutas con sesión obligatoria. */
export const authenticateJWT = (req: AuthRequest, res: Response, next: NextFunction): void => sesion().obligatoria(req, res, next);

/** Intermediario de las rutas con sesión opcional. */
export const optionalAuthenticateJWT = (req: AuthRequest, res: Response, next: NextFunction): void => sesion().opcional(req, res, next);
