import { Router } from 'express';
import type { Server as HttpServer } from 'http';
import swaggerUi from 'swagger-ui-express';
import { montar } from './controllers/rutas/montar';
import { documentoOpenApi } from './controllers/rutas/openapi';
import { AuthController } from './controllers/AuthController';
import { ThreadController } from './controllers/ThreadController';
import { VillacuervosController } from './controllers/VillacuervosController';
import { PersonajeController } from './controllers/PersonajeController';
import { GuionController } from './controllers/GuionController';
import { TraduccionController } from './controllers/TraduccionController';
import { SincronizacionController } from './controllers/SincronizacionController';
import { RitualController } from './controllers/RitualController';
import { EstadisticasController } from './controllers/EstadisticasController';
import { UsuarioController } from './controllers/UsuarioController';
import { LibraryController } from './controllers/LibraryController';
import { CodiceController } from './controllers/CodiceController';
import { PlazaController } from './controllers/PlazaController';
import { SalaConfiguracionController } from './controllers/botc/SalaConfiguracionController';
import { SalaController } from './controllers/botc/SalaController';
import { BolsaController } from './controllers/botc/BolsaController';
import { FarolController } from './controllers/botc/FarolController';
import { DiaController } from './controllers/botc/DiaController';
import { FaseController } from './controllers/botc/FaseController';
import { GrimorioController } from './controllers/botc/GrimorioController';
import { NarradorVirtualController } from './controllers/botc/NarradorVirtualController';
import { NocheController } from './controllers/botc/NocheController';
import { ParticipantesController } from './controllers/botc/ParticipantesController';
import { PreparacionController } from './controllers/botc/PreparacionController';
import { RelojController } from './controllers/botc/RelojController';
import { RevelacionController } from './controllers/botc/RevelacionController';
import { SenalamientoController } from './controllers/botc/SenalamientoController';
import { SalaService } from './services/botc/SalaService';
import { abrirSalaPorSocket } from './infra/socketio/salaPorSocket';

/**
 * Los controladores de la API (/api/…). Cada uno declara su prefijo y sus rutas
 * con decoradores (@Controlador('/library'), @Get('/tree')…) y crea lo que necesita.
 */
export function controladoresApi(): object[] {
  return [
    new AuthController(),
    new ThreadController(),
    new VillacuervosController(),
    new PersonajeController(),
    new GuionController(),
    new TraduccionController(),
    new SincronizacionController(),
    new RitualController(),
    new EstadisticasController(),
    new UsuarioController(),
    new SalaConfiguracionController(),
    new LibraryController(),
    new CodiceController(),
    new PlazaController(),
  ];
}

/** Todas las rutas de la API, para montarlas en /api; su documentación, en /api/docs. */
export function rutasApi(): Router {
  const controladores = controladoresApi();
  const openApi = documentoOpenApi(controladores);
  return Router()
    .get('/health', (_req, res) => {
      res.json({ status: 'ok', api: 'La Secta' });
    })
    .use(montar(controladores))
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
