import { Router } from 'express';
import type { Server as HttpServer } from 'http';
import swaggerUi from 'swagger-ui-express';
import { montar } from '@lasecta/backend-comun/controllers/rutas/montar';
import { documentoOpenApi } from '@lasecta/backend-comun/controllers/rutas/openapi';
import { AuthController } from './controllers/web/usuarios/AuthController';
import { ThreadController } from './controllers/web/hilos/ThreadController';
import { VillacuervosController } from './controllers/web/villacuervos/VillacuervosController';
import { PersonajeController } from './controllers/botc/catalogo/PersonajeController';
import { GuionController } from './controllers/botc/catalogo/GuionController';
import { TraduccionController } from './controllers/botc/catalogo/TraduccionController';
import { SincronizacionController } from './controllers/botc/catalogo/SincronizacionController';
import { RitualController } from './controllers/web/rituales/RitualController';
import { EstadisticasController } from './controllers/botc/estadisticas/EstadisticasController';
import { UsuarioController } from './controllers/web/usuarios/UsuarioController';
import { LibraryController } from './controllers/web/biblioteca/LibraryController';
import { CodiceController } from './controllers/web/codice/CodiceController';
import { PlazaController } from './controllers/web/plaza/PlazaController';
import { SalaConfiguracionController } from './controllers/botc/sala/SalaConfiguracionController';
import { SalaController } from './controllers/botc/sala/SalaController';
import { BolsaController } from './controllers/botc/sala/BolsaController';
import { FarolController } from './controllers/botc/sala/FarolController';
import { DiaController } from './controllers/botc/sala/DiaController';
import { FaseController } from './controllers/botc/sala/FaseController';
import { GrimorioController } from './controllers/botc/sala/GrimorioController';
import { NarradorVirtualController } from './controllers/botc/sala/NarradorVirtualController';
import { NocheController } from './controllers/botc/sala/NocheController';
import { ParticipantesController } from './controllers/botc/sala/ParticipantesController';
import { PreparacionController } from './controllers/botc/sala/PreparacionController';
import { RelojController } from './controllers/botc/sala/RelojController';
import { RevelacionController } from './controllers/botc/sala/RevelacionController';
import { SenalamientoController } from './controllers/botc/sala/SenalamientoController';
import { SalaService } from './services/botc/sala/SalaService';
import { abrirSalaPorSocket } from './infra/socketio/salaPorSocket';
import { rolesBotc, rolesWeb } from './controllers/middlewares/roles';
import { libraryUpload } from './controllers/middlewares/upload';
import esquemas from './controllers/rutas/esquemas.generated.json';

/**
 * Los controladores de la API (/api/…) de la web. Cada uno declara su prefijo y sus
 * rutas con decoradores (@Controlador('/library'), @Get('/tree')…) y crea lo que necesita.
 */
export function controladoresWeb(): object[] {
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

/** Los de Clocktower online (el catálogo, las estadísticas y la configuración de la sala). */
export function controladoresBotc(): object[] {
  return [
    new PersonajeController(),
    new GuionController(),
    new TraduccionController(),
    new SincronizacionController(),
    new EstadisticasController(),
    new SalaConfiguracionController(),
  ];
}

/** Todos los controladores de la API. */
export function controladoresApi(): object[] {
  return [...controladoresWeb(), ...controladoresBotc()];
}

/** Todas las rutas de la API, para montarlas en /api; su documentación, en /api/docs. */
export function rutasApi(): Router {
  const web = controladoresWeb();
  const botc = controladoresBotc();
  const controladores = [...web, ...botc];
  const openApi = documentoOpenApi(controladores, esquemas);
  return Router()
    .get('/health', (_req, res) => {
      res.json({ status: 'ok', api: 'La Secta' });
    })
    .use(montar(web, { buscarRoles: rolesWeb(), subir: (campo) => libraryUpload.single(campo) }))
    .use(montar(botc, { buscarRoles: rolesBotc() }))
    .get('/openapi.json', (_req, res) => {
      res.json(openApi);
    })
    .use('/docs', swaggerUi.serve, swaggerUi.setup(undefined, { swaggerOptions: { url: '/api/openapi.json' } }));
}

/**
 * La sala de juego (en memoria) por WebSocket sobre el mismo servidor HTTP: cada
 * evento (bolsa:*, dia:*…) va a su controlador. Los controladores comparten la
 * única sala, así que reciben su parte de ella.
 */
export function rutasSala(httpServer: HttpServer, salaService = new SalaService()): SalaService {
  abrirSalaPorSocket(httpServer, salaService, {
    sala: new SalaController(salaService),
    bolsa: new BolsaController(salaService.bolsa),
    faroles: new FarolController(salaService.faroles),
    dia: new DiaController(salaService.dia),
    fase: new FaseController(salaService.fase),
    grimorio: new GrimorioController(salaService.grimorio),
    narradorVirtual: new NarradorVirtualController(salaService.narradorVirtual),
    noche: new NocheController(salaService.noche),
    participantes: new ParticipantesController(salaService.participantes),
    preparacion: new PreparacionController(salaService.preparacion),
    reloj: new RelojController(salaService.reloj),
    revelacion: new RevelacionController(salaService.revelacion),
    senalamiento: new SenalamientoController(salaService.senalamiento),
  });
  return salaService;
}
