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
import { SalasController } from './controllers/sala/SalasController';
import { SalaService } from './services/sala/SalaService';
import { SalasService } from './services/sala/SalasService';
import { abrirSalaPorSocket, type ControladoresSala } from './controllers/rutas/salaPorSocket';
import esquemas from './controllers/rutas/esquemas.generated.json';

/** Las salas de juego abiertas: las mismas para la API (la lista, crear una) y para el socket (jugar en ellas). */
export type SalasDeJuego = SalasService<SalaService>;

/** Las salas de juego de verdad (cada una, con lo suyo: ver dependenciasSala). */
export function salasDeJuego(): SalasDeJuego {
  return new SalasService((nombre) => new SalaService(nombre));
}

/**
 * Los controladores de la API (/api/…) de Clocktower online: el catálogo, las
 * estadísticas, la configuración de la sala, las salas abiertas y las skins. Cada uno declara su prefijo y sus
 * rutas con decoradores (@Controlador('/personajes'), @Get('/')…) y crea lo que necesita.
 */
export function controladoresApi(salas: SalasDeJuego = salasDeJuego()): object[] {
  return [
    new SalasController(salas),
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
export function rutasApi(salas?: SalasDeJuego): Router {
  const controladores = controladoresApi(salas);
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

/** Los controladores de la partida de una sala: cada uno recibe su parte de ella. */
const controladoresDeLaPartida = (sala: SalaService) => ({
  bolsa: new BolsaController(sala.bolsa),
  faroles: new FarolController(sala.faroles),
  dia: new DiaController(sala.dia),
  fase: new FaseController(sala.fase),
  grimorio: new GrimorioController(sala.grimorio),
  noche: new NocheController(sala.noche),
  preparacion: new PreparacionController(sala.preparacion),
});

/** Los controladores de lo demás de una sala: quién está, el narrador virtual, el reloj y lo que se enseña a todos. */
const controladoresDeLaPlaza = (sala: SalaService) => ({
  sala: new SalaController(sala),
  narradorVirtual: new NarradorVirtualController(sala.narradorVirtual),
  participantes: new ParticipantesController(sala.participantes),
  reloj: new RelojController(sala.reloj),
  revelacion: new RevelacionController(sala.revelacion),
  senalamiento: new SenalamientoController(sala.senalamiento),
});

/** Los controladores de una sala (los eventos bolsa:*, dia:*… van cada uno al suyo). */
export function controladoresDeSala(sala: SalaService): ControladoresSala {
  return { ...controladoresDeLaPartida(sala), ...controladoresDeLaPlaza(sala) };
}

/**
 * Las salas de juego (en memoria) por WebSocket sobre el mismo servidor HTTP: cada
 * una tiene sus controladores, que se montan cuando llega alguien.
 */
export function rutasSala(httpServer: HttpServer, salas: SalasDeJuego): void {
  abrirSalaPorSocket(httpServer, salas, controladoresDeSala);
}
