import { Router, type RequestHandler } from 'express';
import { authenticateJWT, optionalAuthenticateJWT } from '../middlewares/auth';
import { soloAdministracion } from '../middlewares/roles';
import { libraryUpload } from '../middlewares/upload';
import { definicionDe, type DefinicionRuta } from './decoradores';

/**
 * Un segmento fijo va antes que un parámetro en la misma posición (/photos antes
 * que /:id): así el orden en que se declaran no importa.
 */
function antesQue(a: DefinicionRuta, b: DefinicionRuta): number {
  const sa = a.ruta.split('/');
  const sb = b.ruta.split('/');
  for (let i = 0; i < Math.min(sa.length, sb.length); i++) {
    const pa = sa[i].startsWith(':') ? 1 : 0;
    const pb = sb[i].startsWith(':') ? 1 : 0;
    if (pa !== pb) return pa - pb;
  }
  return 0;
}

/** Lo que va antes del manejador: la sesión, el rol y el archivo que se sube. */
function intermediarios(r: DefinicionRuta): RequestHandler[] {
  // Los controladores reciben AuthRequest (con el usuario del token), que Express no conoce
  const lista: unknown[] = [];
  if (r.sesion === 'obligatoria') lista.push(authenticateJWT);
  if (r.sesion === 'opcional') lista.push(optionalAuthenticateJWT);
  if (r.rol) {
    if (r.sesion !== 'obligatoria') throw new Error(`${r.ruta}: el rol pide sesión obligatoria`);
    lista.push(soloAdministracion());
  }
  if (r.archivo) lista.push(libraryUpload.single(r.archivo));
  return lista as RequestHandler[];
}

/** Las rutas de los controladores, cada uno en su prefijo (que no se puede repetir). */
export function montar(controladores: object[]): Router {
  const router = Router();
  const prefijos = new Set<string>();
  for (const controlador of controladores) {
    const { prefijo, rutas } = definicionDe(controlador);
    if (prefijos.has(prefijo)) throw new Error(`Dos controladores con el prefijo ${prefijo}: un prefijo, un controlador`);
    prefijos.add(prefijo);
    const suyas = Router();
    for (const r of rutas.sort(antesQue)) {
      const manejador = (controlador as Record<string, unknown>)[r.manejador];
      if (typeof manejador !== 'function') throw new Error(`${controlador.constructor.name}.${r.manejador} no es una función`);
      suyas[r.metodo](r.ruta, ...intermediarios(r), manejador as RequestHandler);
    }
    router.use(prefijo, suyas);
  }
  return router;
}
