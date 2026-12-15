import { Router, type RequestHandler } from 'express';
import { authenticateJWT, optionalAuthenticateJWT } from '../middlewares/auth';
import { exigirRol, type BuscarRoles } from '../middlewares/roles';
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

/** Lo que dice cada servidor al montar sus rutas. */
export interface OpcionesMontar {
  /** De dónde salen los roles de quien hace la petición (si alguna ruta pide uno). */
  buscarRoles?: BuscarRoles;
  /** Cómo se recibe el archivo de un campo (si alguna ruta sube uno). */
  subir?: (campo: string) => RequestHandler;
}

/**
 * Lo que va antes del manejador: la sesión, el rol y el archivo que se sube. Los
 * controladores reciben AuthRequest (con el usuario del token), que Express no conoce.
 */
function intermediarios(r: DefinicionRuta, { buscarRoles, subir }: OpcionesMontar): RequestHandler[] {
  return [...sesionDe(r), ...rolDe(r, buscarRoles), ...archivoDe(r, subir)] as RequestHandler[];
}

function sesionDe(r: DefinicionRuta): unknown[] {
  if (r.sesion === 'obligatoria') return [authenticateJWT];
  return r.sesion === 'opcional' ? [optionalAuthenticateJWT] : [];
}

function rolDe(r: DefinicionRuta, buscarRoles?: BuscarRoles): unknown[] {
  if (!r.rol) return [];
  if (r.sesion !== 'obligatoria') throw new Error(`${r.ruta}: el rol pide sesión obligatoria`);
  if (!buscarRoles) throw new Error(`${r.ruta}: pide un rol, y no se ha dicho de dónde salen los roles`);
  return [exigirRol(r.rol, buscarRoles)];
}

function archivoDe(r: DefinicionRuta, subir?: (campo: string) => RequestHandler): unknown[] {
  if (!r.archivo) return [];
  if (!subir) throw new Error(`${r.ruta}: sube un archivo, y no se ha dicho cómo se reciben`);
  return [subir(r.archivo)];
}

/**
 * Las rutas de los controladores, cada uno en su prefijo (que no se puede repetir).
 * Las que piden un rol lo comprueban con `buscarRoles`, y las que suben un archivo lo
 * reciben con `subir`.
 */
export function montar(controladores: object[], opciones: OpcionesMontar = {}): Router {
  comprobarPrefijos(controladores);
  const router = Router();
  for (const controlador of controladores) {
    const { prefijo, rutas } = definicionDe(controlador);
    router.use(prefijo, rutasDe(controlador, rutas, opciones));
  }
  return router;
}

/** Un prefijo, un controlador. */
function comprobarPrefijos(controladores: object[]): void {
  const prefijos = controladores.map((controlador) => definicionDe(controlador).prefijo);
  const repetido = prefijos.find((prefijo, i) => prefijos.indexOf(prefijo) !== i);
  if (repetido) throw new Error(`Dos controladores con el prefijo ${repetido}: un prefijo, un controlador`);
}

/** Las rutas de un controlador (las fijas antes que las de parámetros), con sus intermediarios. */
function rutasDe(controlador: object, rutas: DefinicionRuta[], opciones: OpcionesMontar): Router {
  const suyas = Router();
  for (const r of rutas.sort(antesQue)) {
    const manejador = manejadorDe(controlador, r);
    suyas[r.metodo](r.ruta, ...intermediarios(r, opciones), manejador);
  }
  return suyas;
}

function manejadorDe(controlador: object, r: DefinicionRuta): RequestHandler {
  const manejador = (controlador as Record<string, unknown>)[r.manejador];
  if (typeof manejador !== 'function') throw new Error(`${controlador.constructor.name}.${r.manejador} no es una función`);
  return manejador as RequestHandler;
}
