import jwt from 'jsonwebtoken';
import type { NextFunction, Response } from 'express';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SesionJwt, type AuthRequest } from '../src/controllers/middlewares/auth';
import { leerConfigAuth } from '../src/config/auth';

const SECRETO = 'secreto-de-las-pruebas';
const sesion = new SesionJwt({ secreto: SECRETO });
const token = (secreto = SECRETO) => jwt.sign({ id: 'u1', username: 'ana' }, secreto);

/** Una petición con esa cabecera Authorization (o ese ?token=) y una respuesta que apunta lo que se contesta. */
function peticion({ cabecera, query }: { cabecera?: string; query?: string } = {}) {
  const req = { headers: cabecera ? { authorization: cabecera } : {}, query: query ? { token: query } : {} } as unknown as AuthRequest;
  const contestado: { estado?: number; cuerpo?: unknown } = {};
  const res = {
    status: (estado: number) => ((contestado.estado = estado), res),
    json: (cuerpo: unknown) => ((contestado.cuerpo = cuerpo), res),
  } as unknown as Response;
  const next = vi.fn() as unknown as NextFunction;
  return { req, res, next, contestado };
}

describe('SesionJwt', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('el usuario de un token válido; null si es falso o no es un token', () => {
    expect(sesion.usuario(token())).toEqual({ id: 'u1', username: 'ana' });
    expect(sesion.usuario(token('otro-secreto'))).toBeNull();
    expect(sesion.usuario('basura')).toBeNull();
  });

  it('sesión obligatoria: sin cabecera, NO_SESSION; con un token falso, SESSION_EXPIRED; con uno bueno, pasa con su usuario', () => {
    const sin = peticion();
    sesion.obligatoria(sin.req, sin.res, sin.next);
    expect(sin.contestado).toMatchObject({ estado: 401, cuerpo: { code: 'NO_SESSION' } });

    const falsa = peticion({ cabecera: `Bearer ${token('otro-secreto')}` });
    sesion.obligatoria(falsa.req, falsa.res, falsa.next);
    expect(falsa.contestado).toMatchObject({ estado: 401, cuerpo: { code: 'SESSION_EXPIRED' } });
    expect(falsa.next).not.toHaveBeenCalled();

    const buena = peticion({ cabecera: `Bearer ${token()}` });
    sesion.obligatoria(buena.req, buena.res, buena.next);
    expect(buena.req.user).toMatchObject({ id: 'u1', username: 'ana' });
    expect(buena.next).toHaveBeenCalled();
  });

  it('sesión opcional: sigue siempre, con el usuario si el token (de la cabecera o de ?token=) vale', () => {
    const porQuery = peticion({ query: token() });
    sesion.opcional(porQuery.req, porQuery.res, porQuery.next);
    expect(porQuery.req.user).toMatchObject({ id: 'u1' });

    const falsa = peticion({ cabecera: `Bearer ${token('otro-secreto')}` });
    sesion.opcional(falsa.req, falsa.res, falsa.next);
    expect(falsa.req.user).toBeUndefined();
    expect(falsa.next).toHaveBeenCalled();
  });

  it('sin JWT_SECRET no hay configuración (ni un secreto por defecto)', () => {
    vi.stubEnv('JWT_SECRET', '');
    expect(() => leerConfigAuth()).toThrow(/JWT_SECRET/);
  });
});
