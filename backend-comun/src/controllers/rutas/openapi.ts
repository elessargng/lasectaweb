import { definicionDe, type DefinicionRuta } from './decoradores';

/**
 * El OpenAPI de la API (lo enseña Swagger UI en /api/docs), sacado de los mismos
 * decoradores con los que se montan las rutas. Los esquemas de los tipos (cuerpo y
 * respuesta) los genera `npm run docs:esquemas` de cada servidor desde sus tipos de
 * TypeScript (ver esquemas.ts), y se los pasa.
 */

type Esquema = Record<string, unknown>;

/** Un tipo por su nombre; con [] al final, una lista de ellos. */
function esquemaDe(tipo: string): Esquema {
  if (tipo.endsWith('[]')) return { type: 'array', items: esquemaDe(tipo.slice(0, -2)) };
  return { $ref: `#/components/schemas/${tipo}` };
}

/** La operación de una ruta, como la describe OpenAPI. */
function operacion(clase: string, prefijo: string, r: DefinicionRuta): Esquema {
  return {
    tags: [prefijo.slice(1)], operationId: `${clase}.${r.manejador}`,
    ...(r.resumen && { summary: r.resumen }),
    ...parametrosDe(r.ruta),
    ...seguridadDe(r.sesion),
    ...cuerpoDe(r),
    responses: respuestasDe(r),
  };
}

/** Los parámetros de la ruta (/:id), si los tiene. */
function parametrosDe(ruta: string): Esquema {
  const parametros = [...ruta.matchAll(/:(\w+)/g)].map(([, name]) => ({ name, in: 'path', required: true, schema: { type: 'string' } }));
  return parametros.length ? { parameters: parametros } : {};
}

/** Con sesión opcional, se puede llamar sin token ({}) o con él. */
function seguridadDe(sesion: DefinicionRuta['sesion']): Esquema {
  if (!sesion) return {};
  return { security: sesion === 'obligatoria' ? [{ bearerAuth: [] }] : [{}, { bearerAuth: [] }] };
}

/** Lo que se manda: un archivo (multipart) o un JSON, si la ruta recibe algo. */
function cuerpoDe(r: DefinicionRuta): Esquema {
  if (r.archivo) return { requestBody: { required: true, content: { 'multipart/form-data': { schema: esquemaDeArchivo(r.archivo) } } } };
  return r.cuerpo ? { requestBody: { required: true, content: { 'application/json': { schema: esquemaDe(r.cuerpo) } } } } : {};
}

function esquemaDeArchivo(campo: string): Esquema {
  return { type: 'object', properties: { [campo]: { type: 'string', format: 'binary' } }, required: [campo] };
}

/** Lo que contesta: lo suyo y, si pide sesión o un rol, el 401 y el 403. */
function respuestasDe(r: DefinicionRuta): Record<string, Esquema> {
  const contenido = r.respuesta ? { content: { 'application/json': { schema: esquemaDe(r.respuesta) } } } : {};
  const respuestas: Record<string, Esquema> = { '200': { description: 'Bien', ...contenido } };
  if (r.sesion === 'obligatoria') respuestas['401'] = { description: 'Sin sesión' };
  if (r.rol) respuestas['403'] = { description: `Solo con el rol ${r.rol}` };
  return respuestas;
}

const SEGURIDAD = { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } };

/** El documento OpenAPI 3.1 de las rutas de esos controladores (montadas en /api). */
export function documentoOpenApi(controladores: object[], esquemas: Record<string, unknown>): Esquema {
  return {
    openapi: '3.1.0',
    info: { title: 'API de La Secta', version: '1.0.0' },
    servers: [{ url: '/api' }],
    paths: rutasOpenApi(controladores),
    components: { securitySchemes: SEGURIDAD, schemas: esquemas },
  };
}

/** Las rutas de todos los controladores, en la forma de OpenAPI (/skins/{id}), con sus operaciones. */
function rutasOpenApi(controladores: object[]): Record<string, Record<string, Esquema>> {
  const paths: Record<string, Record<string, Esquema>> = {};
  for (const controlador of controladores) {
    const { prefijo, rutas } = definicionDe(controlador);
    for (const r of rutas) (paths[rutaOpenApi(prefijo, r.ruta)] ??= {})[r.metodo] = operacion(controlador.constructor.name, prefijo, r);
  }
  return paths;
}

const rutaOpenApi = (prefijo: string, ruta: string): string => (prefijo + (ruta === '/' ? '' : ruta)).replace(/:(\w+)/g, '{$1}');
