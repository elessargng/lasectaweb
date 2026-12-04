import { Router } from 'express';
import swaggerUi from 'swagger-ui-express';
import { montar } from '@lasecta/backend-comun/controllers/rutas/montar';
import { documentoOpenApi } from '@lasecta/backend-comun/controllers/rutas/openapi';
import { AuthController } from './controllers/web/usuarios/AuthController';
import { ThreadController } from './controllers/web/hilos/ThreadController';
import { VillacuervosController } from './controllers/web/villacuervos/VillacuervosController';
import { RitualController } from './controllers/web/rituales/RitualController';
import { UsuarioController } from './controllers/web/usuarios/UsuarioController';
import { LibraryController } from './controllers/web/biblioteca/LibraryController';
import { CodiceController } from './controllers/web/codice/CodiceController';
import { PlazaController } from './controllers/web/plaza/PlazaController';
import { rolesWeb } from './controllers/middlewares/roles';
import { libraryUpload } from './controllers/middlewares/upload';
import esquemas from './controllers/rutas/esquemas.generated.json';

/**
 * Los controladores de la API (/api/…) de la web. Cada uno declara su prefijo y sus
 * rutas con decoradores (@Controlador('/library'), @Get('/tree')…) y crea lo que necesita.
 */
export function controladoresApi(): object[] {
  return [
    new AuthController(),
    new ThreadController(),
    new VillacuervosController(),
    new RitualController(),
    new UsuarioController(),
    new LibraryController(),
    new CodiceController(),
    new PlazaController(),
  ];
}

/** Todas las rutas de la API, para montarlas en /api; su documentación, en /api/docs. */
export function rutasApi(): Router {
  const controladores = controladoresApi();
  const openApi = documentoOpenApi(controladores, esquemas);
  return Router()
    .get('/health', (_req, res) => {
      res.json({ status: 'ok', api: 'La Secta' });
    })
    .use(montar(controladores, { buscarRoles: rolesWeb(), subir: (campo) => libraryUpload.single(campo) }))
    .get('/openapi.json', (_req, res) => {
      res.json(openApi);
    })
    .use('/docs', swaggerUi.serve, swaggerUi.setup(undefined, { swaggerOptions: { url: '/api/openapi.json' } }));
}

