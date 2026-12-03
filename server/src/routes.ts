import { Router } from 'express';
import type { Server as HttpServer } from 'http';
import swaggerUi from 'swagger-ui-express';
import { montar } from './controllers/rutas/montar';
import { documentoOpenApi } from './controllers/rutas/openapi';
import { AuthController } from './controllers/web/usuarios/AuthController';
import { ThreadController } from './controllers/web/hilos/ThreadController';
import { VillacuervosController } from './controllers/botc/catalogo/VillacuervosController';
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
