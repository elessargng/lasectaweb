import type { NextFunction, Response } from 'express';
import type { AuthRequest } from './auth';

/** Los roles de quien hace la petición (con sesión), o null si su cuenta no existe. */
export type BuscarRoles = (req: AuthRequest) => Promise<string[] | null>;

/**
 * Deja pasar solo a quien tenga ese rol (va después de authenticateJWT). Los
 * roles se consultan en cada petición: quitar un rol surte efecto al momento.
 */
export function exigirRol(rol: string, buscarRoles: BuscarRoles) {
  return async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (await tieneRol(req, rol, buscarRoles)) return next();
      res.status(403).json({ error: 'No tienes permisos para ver esto.' });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  };
}

/** Si quien hace la petición (con sesión) tiene ese rol. */
async function tieneRol(req: AuthRequest, rol: string, buscarRoles: BuscarRoles): Promise<boolean> {
  const roles = req.user ? await buscarRoles(req) : null;
  return !!roles?.includes(rol);
}
