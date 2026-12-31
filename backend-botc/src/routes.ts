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
import { ChatController } from './controllers/sala/ChatController';
import { ConversacionesController } from './controllers/sala/ConversacionesController';
import { VideollamadaController } from './controllers/sala/VideollamadaController';
import { AspectoSalaController } from './controllers/sala/AspectoSalaController';
import { ApuntesGrimorioController } from './controllers/sala/ApuntesGrimorioController';
import { SalaController } from './controllers/sala/SalaController';
import { BolsaController } from './controllers/sala/BolsaController';
import { FarolController } from './controllers/sala/FarolController';
import { DiaController } from './controllers/sala/DiaController';
import { FaseController } from './controllers/sala/FaseController';
import { GrimorioController } from './controllers/sala/GrimorioController';
import { NarradorVirtualController } from './controllers/sala/NarradorVirtualController';
import { NocheController } from './controllers/sala/NocheController';
import { NarradoresController } from './controllers/sala/NarradoresController';
import { ParticipantesController } from './controllers/sala/ParticipantesController';
import { PerfilSalaController } from './controllers/sala/PerfilSalaController';
import { PreparacionController } from './controllers/sala/PreparacionController';
import { RelojController } from './controllers/sala/RelojController';
import { RevelacionController } from './controllers/sala/RevelacionController';
import { SenalamientoController } from './controllers/sala/SenalamientoController';
import { rolesBotc } from './controllers/middlewares/roles';
import { SalasController } from './controllers/sala/SalasController';
import { SalaCompartida } from './services/sala/SalaCompartida';
import { SalasService } from './services/sala/SalasService';
import { abrirSalaPorSocket, type ControladoresSala } from './controllers/rutas/salaPorSocket';
import esquemas from './controllers/rutas/esquemas.generated.json';

/** Las salas de juego abiertas: las mismas para la API (la lista, crear una) y para el socket (jugar en ellas). */
export type SalasDeJuego = SalasService<SalaCompartida>;

/** Las salas de juego de verdad (cada una, con lo suyo: ver dependenciasSala). */
export function salasDeJuego(): SalasDeJuego {
  return new SalasService((nombre) => new SalaCompartida(nombre));
}

/**
 * Los controladores de la API (/api/…) de Clocktower online: el catálogo, las
 * estadísticas, la configuración de la sala, las salas abiertas y las skins. Cada uno declara su prefijo y sus
 * rutas con decoradores (@Controlador('/personajes'), @Get('/')…) y crea lo que necesita.
 */
export function controladoresApi(salas: SalasDeJuego = salasDeJuego()): object[] {
  const catalogo = [new PersonajeController(), new GuionController(), new TraduccionController(), new SincronizacionController()];
  return [new SalasController(salas), ...catalogo, new EstadisticasController(), new SalaConfiguracionController(), new SkinController()];
}

/** Todas las rutas de la API, para montarlas en /api; su documentación, en /api/docs. */
export function rutasApi(salas?: SalasDeJuego): Router {
  const controladores = controladoresApi(salas);
  const openApi = documentoOpenApi(controladores, esquemas);
  return Router()
    .get('/health', (_req, res) => void res.json({ status: 'ok', api: 'Clocktower online' }))
    .use(montar(controladores, { buscarRoles: rolesBotc(), subir: subidaBotc }))
    .get('/openapi.json', (_req, res) => void res.json(openApi))
    .use('/docs', swaggerUi.serve, swaggerUi.setup(undefined, { swaggerOptions: { url: '/api/openapi.json' } }));
}

/** Los controladores de la partida de una sala: cada uno crea su servicio con ella. */
const controladoresDeLaPartida = (sala: SalaCompartida) => ({
  bolsa: new BolsaController(sala),
  faroles: new FarolController(sala),
  dia: new DiaController(sala),
  fase: new FaseController(sala),
  noche: new NocheController(sala),
  preparacion: new PreparacionController(sala),
});

/** Los controladores de lo que lleva el narrador aparte de la partida: su grimorio (fichas y apuntes) y el aspecto de la sala. */
const controladoresDelNarrador = (sala: SalaCompartida) => ({
  grimorio: new GrimorioController(sala),
  apuntes: new ApuntesGrimorioController(sala),
  aspecto: new AspectoSalaController(sala),
});

/** Los controladores de lo demás de una sala: quién está, el narrador virtual, el reloj y lo que se enseña a todos. */
const controladoresDeLaPlaza = (sala: SalaCompartida) => ({
  sala: new SalaController(sala),
  narradorVirtual: new NarradorVirtualController(sala),
  narradores: new NarradoresController(sala),
  participantes: new ParticipantesController(sala),
  perfil: new PerfilSalaController(sala),
  reloj: new RelojController(sala),
  revelacion: new RevelacionController(sala),
  senalamiento: new SenalamientoController(sala),
});

/** Los controladores de cómo se habla en una sala: por escrito, en privado y con cámara y micrófono. */
const controladoresDeHablar = (sala: SalaCompartida) => ({
  chat: new ChatController(sala),
  conversaciones: new ConversacionesController(sala),
  video: new VideollamadaController(sala),
});

/** Los controladores de una sala (los eventos bolsa:*, dia:*… van cada uno al suyo). */
export function controladoresDeSala(sala: SalaCompartida): ControladoresSala {
  return { ...controladoresDeLaPartida(sala), ...controladoresDelNarrador(sala), ...controladoresDeLaPlaza(sala), ...controladoresDeHablar(sala) };
}

/**
 * Las salas de juego (en memoria) por WebSocket sobre el mismo servidor HTTP: cada
 * una tiene sus controladores, que se montan cuando llega alguien.
 */
export function rutasSala(httpServer: HttpServer, salas: SalasDeJuego): void {
  abrirSalaPorSocket(httpServer, salas, controladoresDeSala);
}
