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
 * Las rutas de la API de Clocktower online se declaran con decoradores en cada controlador. Esta es la
 * lista de las que hay (método, ruta, sesión, rol y archivo que se sube): si una
 * cambia, que sea a propósito.
 */
const RUTAS = [
  'DELETE /sala/perfiles/:id obligatoria - -',
  'DELETE /skins/:id obligatoria admin -',
  'GET /admin/sincronizaciones obligatoria admin -',
  'GET /estadisticas - - -',
  'GET /estadisticas/:userId opcional - -',
  'GET /estadisticas/:userId/historial opcional - -',
  'GET /estadisticas/mias obligatoria - -',
  'GET /guiones/predeterminados - - -',
  'GET /idiomas - - -',
  'GET /idiomas/:id/traducciones - - -',
  'GET /personajes - - -',
  'GET /sala/configuracion obligatoria - -',
  'GET /salas - - -',
  'GET /skins - - -',
  'GET /skins/:id - - -',
  'GET /skins/gestion obligatoria admin -',
  'POST /sala/perfiles obligatoria - -',
  'POST /salas obligatoria - -',
  'POST /skins obligatoria admin -',
  'POST /skins/:id/archivos obligatoria admin archivo',
  'POST /skins/:id/clonar obligatoria admin -',
  'POST /skins/:id/versionar obligatoria admin -',
  'PUT /sala/configuracion obligatoria - -',
  'PUT /skins/:id obligatoria admin -',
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
    expect(() => montar(controladoresApi(), { buscarRoles: async () => [], subir: () => (_q, _r, next) => next() })).not.toThrow();
    expect(() => montar(controladoresApi()), 'una ruta pide un rol: hay que decir de dónde salen').toThrow('pide un rol');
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
    expect(Object.keys(doc.paths)).toContain('/estadisticas/{userId}/historial');
    const faltan = tiposNombrados().filter((t) => !(t in esquemas));
    expect(faltan, 'Faltan esquemas: npm run docs:esquemas').toEqual([]);
  });

  it('los esquemas están al día con los tipos (si no: npm run docs:esquemas)', () => {
    expect(generarEsquemas()).toEqual(esquemas);
  }, 300_000);
});
