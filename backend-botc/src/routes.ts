import { Router } from 'express';
import type { Server as HttpServer } from 'http';
import swaggerUi from 'swagger-ui-express';
import { montar } from '@lasecta/backend-comun/controllers/rutas/montar';
import { documentoOpenApi } from '@lasecta/backend-comun/controllers/rutas/openapi';
import { PersonajeController } from './controllers/catalogo/PersonajeController';
import { GuionController } from './controllers/catalogo/GuionController';
import { TraduccionController } from './controllers/catalogo/TraduccionController';
import { SincronizacionController } from './controllers/catalogo/SincronizacionController';
import { EstadisticasController } from './controllers/estadisticas/EstadisticasController';
import { SalaConfiguracionController } from './controllers/sala/SalaConfiguracionController';
import { SkinController } from './controllers/skins/SkinController';
import { subidaBotc } from './controllers/middlewares/subida';
import { SalaController } from './controllers/sala/SalaController';
import { BolsaController } from './controllers/sala/BolsaController';
import { FarolController } from './controllers/sala/FarolController';
import { DiaController } from './controllers/sala/DiaController';
import { FaseController } from './controllers/sala/FaseController';
import { GrimorioController } from './controllers/sala/GrimorioController';
import { NarradorVirtualController } from './controllers/sala/NarradorVirtualController';
import { NocheController } from './controllers/sala/NocheController';
import { ParticipantesController } from './controllers/sala/ParticipantesController';
import { PreparacionController } from './controllers/sala/PreparacionController';
import { RelojController } from './controllers/sala/RelojController';
import { RevelacionController } from './controllers/sala/RevelacionController';
import { SenalamientoController } from './controllers/sala/SenalamientoController';
import { rolesBotc } from './controllers/middlewares/roles';
import { SalaService } from './services/sala/SalaService';
import { abrirSalaPorSocket } from './controllers/rutas/salaPorSocket';
import esquemas from './controllers/rutas/esquemas.generated.json';

/**
 * Los controladores de la API (/api/…) de Clocktower online: el catálogo, las
 * estadísticas, la configuración de la sala y las skins. Cada uno declara su prefijo y sus
 * rutas con decoradores (@Controlador('/personajes'), @Get('/')…) y crea lo que necesita.
 */
export function controladoresApi(): object[] {
  return [
    new PersonajeController(),
    new GuionController(),
    new TraduccionController(),
    new SincronizacionController(),
    new EstadisticasController(),
    new SalaConfiguracionController(),
    new SkinController(),
  ];
}

/** Todas las rutas de la API, para montarlas en /api; su documentación, en /api/docs. */
export function rutasApi(): Router {
  const controladores = controladoresApi();
  const openApi = documentoOpenApi(controladores, esquemas);
  return Router()
    .get('/health', (_req, res) => {
      res.json({ status: 'ok', api: 'Clocktower online' });
    })
    .use(montar(controladores, { buscarRoles: rolesBotc(), subir: subidaBotc }))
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
