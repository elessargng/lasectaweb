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

function operacion(clase: string, prefijo: string, r: DefinicionRuta): Esquema {
  const parametros = [...r.ruta.matchAll(/:(\w+)/g)].map(([, nombre]) => ({
    name: nombre,
    in: 'path',
    required: true,
    schema: { type: 'string' },
  }));
  const respuestas: Record<string, Esquema> = {
    '200': {
      description: 'Bien',
      ...(r.respuesta && { content: { 'application/json': { schema: esquemaDe(r.respuesta) } } }),
    },
  };
  if (r.sesion === 'obligatoria') respuestas['401'] = { description: 'Sin sesión' };
  if (r.rol) respuestas['403'] = { description: `Solo con el rol ${r.rol}` };
  let cuerpo: Esquema | undefined;
  if (r.archivo) {
    cuerpo = {
      required: true,
      content: {
        'multipart/form-data': {
          schema: { type: 'object', properties: { [r.archivo]: { type: 'string', format: 'binary' } }, required: [r.archivo] },
        },
      },
    };
  } else if (r.cuerpo) {
    cuerpo = { required: true, content: { 'application/json': { schema: esquemaDe(r.cuerpo) } } };
  }
  return {
    tags: [prefijo.slice(1)],
    operationId: `${clase}.${r.manejador}`,
    ...(r.resumen && { summary: r.resumen }),
    ...(parametros.length && { parameters: parametros }),
    // Con sesión opcional, se puede llamar sin token ({}) o con él
    ...(r.sesion && { security: r.sesion === 'obligatoria' ? [{ bearerAuth: [] }] : [{}, { bearerAuth: [] }] }),
    ...(cuerpo && { requestBody: cuerpo }),
    responses: respuestas,
  };
}

/** El documento OpenAPI 3.1 de las rutas de esos controladores (montadas en /api). */
export function documentoOpenApi(controladores: object[], esquemas: Record<string, unknown>): Esquema {
  const paths: Record<string, Record<string, Esquema>> = {};
  for (const controlador of controladores) {
    const { prefijo, rutas } = definicionDe(controlador);
    for (const r of rutas) {
      const ruta = (prefijo + (r.ruta === '/' ? '' : r.ruta)).replace(/:(\w+)/g, '{$1}');
      (paths[ruta] ??= {})[r.metodo] = operacion(controlador.constructor.name, prefijo, r);
    }
  }
  return {
    openapi: '3.1.0',
    info: { title: 'API de La Secta', version: '1.0.0' },
    servers: [{ url: '/api' }],
    paths,
    components: {
      securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
      schemas: esquemas,
    },
  };
}
