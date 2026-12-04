import http from 'http';
import type { AddressInfo } from 'net';
import express, { type Request, type Response } from 'express';
import { describe, expect, it } from 'vitest';
import { controladoresApi } from '../src/routes';
import { Controlador, Get, definicionDe } from '@lasecta/backend-comun/controllers/rutas/decoradores';
import { montar } from '@lasecta/backend-comun/controllers/rutas/montar';
import { documentoOpenApi } from '@lasecta/backend-comun/controllers/rutas/openapi';
import esquemas from '../src/controllers/rutas/esquemas.generated.json';
import { generarEsquemas, tiposNombrados } from '../scripts/esquemas';

/**
 * Las rutas de la API se declaran con decoradores en cada controlador. Esta es la
 * lista de las que hay (método, ruta, sesión, rol y archivo que se sube): si una
 * cambia, que sea a propósito.
 */
const RUTAS = [
  'DELETE /library/documents/:id obligatoria - -',
  'DELETE /library/links/:id obligatoria - -',
  'DELETE /library/pov-matches/:id obligatoria - -',
  'DELETE /library/sections/:id obligatoria - -',
  'DELETE /library/versions/:id obligatoria - -',
  'DELETE /rituals/:id obligatoria - -',
  'DELETE /rituals/:id/photos/:photoId obligatoria - -',
  'DELETE /rituals/:id/signups obligatoria - -',
  'DELETE /sala/perfiles/:id obligatoria - -',
  'GET /admin/sincronizaciones obligatoria admin -',
  'GET /auth/confirm - - -',
  'GET /auth/profile obligatoria - -',
  'GET /auth/role-requests/my obligatoria - -',
  'GET /auth/role-requests/pending obligatoria - -',
  'GET /auth/users obligatoria - -',
  'GET /codice - - -',
  'GET /codice/rules/:id/history - - -',
  'GET /codice/sections - - -',
  'GET /codice/verify - - -',
  'GET /estadisticas - - -',
  'GET /estadisticas/:userId opcional - -',
  'GET /estadisticas/:userId/historial opcional - -',
  'GET /estadisticas/mias obligatoria - -',
  'GET /guiones/predeterminados - - -',
  'GET /idiomas - - -',
  'GET /idiomas/:id/traducciones - - -',
  'GET /library/pov-matches/:id opcional - -',
  'GET /library/tree opcional - -',
  'GET /library/versions/:id/download opcional - -',
  'GET /library/versions/:id/download/:filename opcional - -',
  'GET /personajes - - -',
  'GET /plaza/proposals - - -',
  'GET /plaza/proposals/:id opcional - -',
  'GET /plaza/proposals/:id/record - - -',
  'GET /plaza/proposals/:id/verify - - -',
  'GET /rituals opcional - -',
  'GET /rituals/:id opcional - -',
  'GET /rituals/photos opcional - -',
  'GET /rituals/storytellers obligatoria - -',
  'GET /sala/configuracion obligatoria - -',
  'GET /threads - - -',
  'GET /usuarios/:userId/perfil - - -',
  'GET /usuarios/perfiles - - -',
  'GET /villacuervos/jinxes - - -',
  'GET /villacuervos/plays/pending - - -',
  'GET /villacuervos/roles - - -',
  'GET /villacuervos/roles/:key - - -',
  'GET /villacuervos/translations - - -',
  'GET /villacuervos/translations/:slug - - -',
  'PATCH /rituals/:id/photos/:photoId obligatoria - -',
  'PATCH /villacuervos/plays/:playSlug obligatoria - -',
  'POST /auth/forgot-password - - -',
  'POST /auth/login - - -',
  'POST /auth/register - - -',
  'POST /auth/reset-password - - -',
  'POST /auth/role-request obligatoria - -',
  'POST /library/documents obligatoria - file',
  'POST /library/documents/:id/versions obligatoria - file',
  'POST /library/links obligatoria - -',
  'POST /library/pov-matches obligatoria - -',
  'POST /library/sections obligatoria - -',
  'POST /plaza/proposals obligatoria - -',
  'POST /plaza/proposals/:id/check-receipt - - -',
  'POST /plaza/proposals/:id/comments obligatoria - -',
  'POST /plaza/proposals/:id/release-turn - - -',
  'POST /plaza/proposals/:id/vote obligatoria - -',
  'POST /rituals obligatoria - -',
  'POST /rituals/:id/photos obligatoria - -',
  'POST /rituals/:id/signups obligatoria - -',
  'POST /sala/perfiles obligatoria - -',
  'POST /threads - - -',
  'POST /threads/:threadId/comments - - -',
  'POST /villacuervos/plays obligatoria - -',
  'PUT /auth/profile obligatoria - -',
  'PUT /auth/role-requests/:requestId/resolve obligatoria - -',
  'PUT /auth/users/:userId/roles obligatoria - -',
  'PUT /library/documents/:id obligatoria - -',
  'PUT /library/links/:id obligatoria - -',
  'PUT /library/pov-matches/:id obligatoria - -',
  'PUT /library/sections/:id obligatoria - -',
  'PUT /rituals/:id obligatoria - -',
  'PUT /sala/configuracion obligatoria - -',
];

const filas = () =>
  controladoresApi()
    .flatMap((c) => {
      const { prefijo, rutas } = definicionDe(c);
      return rutas.map(
        (r) =>
          `${r.metodo.toUpperCase()} ${prefijo}${r.ruta === '/' ? '' : r.ruta} ${r.sesion ?? '-'} ${r.rol ?? '-'} ${r.archivo ?? '-'}`,
      );
    })
    .sort();

describe('las rutas de la API', () => {
  it('son las de siempre, con su sesión, su rol y su archivo', () => {
    expect(filas()).toEqual(RUTAS);
  });

  it('un prefijo, un controlador', () => {
    const prefijos = controladoresApi().map((c) => definicionDe(c).prefijo);
    expect(new Set(prefijos).size).toBe(prefijos.length);
    expect(() => montar(controladoresApi(), { buscarRoles: async () => [], subir: () => (_req, _res, sigue) => sigue() })).not.toThrow();
    expect(() => montar(controladoresApi(), { subir: () => (_req, _res, sigue) => sigue() }), 'una ruta pide un rol: hay que decir de dónde salen').toThrow('pide un rol');
    expect(() => montar(controladoresApi(), { buscarRoles: async () => [] }), 'una ruta sube un archivo: hay que decir cómo').toThrow('sube un archivo');
  });

  it('un segmento fijo gana a un parámetro, se declaren en el orden que se declaren', async () => {
    @Controlador('/prueba')
    class PruebaController {
      @Get('/:id')
      uno = (_req: Request, res: Response) => void res.send('uno');
      @Get('/fotos')
      fotos = (_req: Request, res: Response) => void res.send('fotos');
    }
    const app = express().use(montar([new PruebaController()]));
    const servidor = http.createServer(app).listen(0);
    try {
      const { port } = servidor.address() as AddressInfo;
      expect(await (await fetch(`http://localhost:${port}/prueba/fotos`)).text()).toBe('fotos');
      expect(await (await fetch(`http://localhost:${port}/prueba/7`)).text()).toBe('uno');
    } finally {
      servidor.close();
    }
  });
});

describe('la documentación (OpenAPI)', () => {
  it('tiene todas las rutas, y los tipos que nombran existen', () => {
    const doc = documentoOpenApi(controladoresApi(), esquemas) as { paths: Record<string, Record<string, unknown>> };
    const operaciones = Object.values(doc.paths).reduce((n, p) => n + Object.keys(p).length, 0);
    expect(operaciones).toBe(RUTAS.length);
    expect(Object.keys(doc.paths)).toContain('/rituals/{id}/photos/{photoId}');
    const faltan = tiposNombrados().filter((t) => !(t in esquemas));
    expect(faltan, 'Faltan esquemas: npm run docs:esquemas').toEqual([]);
  });

  it('los esquemas están al día con los tipos (si no: npm run docs:esquemas)', () => {
    expect(generarEsquemas()).toEqual(esquemas);
  }, 300_000);
});
