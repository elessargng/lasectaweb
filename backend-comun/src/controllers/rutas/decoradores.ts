/**
 * Las rutas de la API se declaran en cada controlador, encima del método que las
 * atiende:
 *
 *   @Controlador('/library')
 *   export class LibraryController {
 *     @Get('/tree', { sesion: 'opcional', respuesta: 'LibrarySection[]' })
 *     getTree = async (req: AuthRequest, res: Response) => { … };
 *   }
 *
 * Las opciones dicen a la vez cómo se monta la ruta (montar.ts) y cómo se
 * documenta (openapi.ts): un prefijo, un controlador.
 *
 * Son decoradores de TypeScript «experimentalDecorators» (los que entienden tsc,
 * ts-node y el transformador de Vitest): cada uno apunta la ruta en la clase.
 */

export type Metodo = 'get' | 'post' | 'put' | 'patch' | 'delete';

export interface OpcionesRuta {
  /** Si hace falta iniciar sesión (authenticateJWT) o vale con o sin ella (optionalAuthenticateJWT). */
  sesion?: 'obligatoria' | 'opcional';
  /** Solo para quien tenga ese rol (va con sesión obligatoria). */
  rol?: 'admin';
  /** El campo del formulario multipart con el archivo que se sube. */
  archivo?: string;
  /** Qué hace, para la documentación. */
  resumen?: string;
  /** El tipo del cuerpo (nombre de un tipo exportado de src/; con [] si es una lista). */
  cuerpo?: string;
  /** El tipo de la respuesta (como cuerpo). */
  respuesta?: string;
}

export interface DefinicionRuta extends OpcionesRuta {
  metodo: Metodo;
  /** Relativa al prefijo del controlador ('/' es el propio prefijo). */
  ruta: string;
  /** El campo del controlador que la atiende. */
  manejador: string;
}

export interface DefinicionControlador {
  prefijo: string;
  rutas: DefinicionRuta[];
}

const prefijos = new WeakMap<Function, string>();
const rutas = new WeakMap<Function, DefinicionRuta[]>();

/** El prefijo de todas las rutas del controlador (p. ej. '/library'). */
export function Controlador(prefijo: string) {
  if (!/^\/[\w-]+$/.test(prefijo)) throw new Error(`Prefijo de controlador no válido: «${prefijo}»`);
  return (clase: Function): void => {
    prefijos.set(clase, prefijo);
  };
}

const decoradorDe =
  (metodo: Metodo) =>
  (ruta: string, opciones: OpcionesRuta = {}) =>
  // En un campo, el decorador recibe el prototipo de la clase
  (prototipo: object, campo: string | symbol): void => {
    if (!ruta.startsWith('/')) throw new Error(`La ruta «${ruta}» tiene que empezar por /`);
    const clase = prototipo.constructor;
    if (!rutas.has(clase)) rutas.set(clase, []);
    rutas.get(clase)!.push({ metodo, ruta, manejador: String(campo), ...opciones });
  };

export const Get = decoradorDe('get');
export const Post = decoradorDe('post');
export const Put = decoradorDe('put');
export const Patch = decoradorDe('patch');
export const Delete = decoradorDe('delete');

/** El prefijo y las rutas que declara un controlador (o error si no lleva @Controlador). */
export function definicionDe(controlador: object): DefinicionControlador {
  const clase = controlador.constructor;
  const prefijo = prefijos.get(clase);
  if (prefijo === undefined) throw new Error(`${clase.name} no lleva @Controlador`);
  return { prefijo, rutas: [...(rutas.get(clase) ?? [])] };
}
