import type { Server as HttpServer } from 'http';
import { Server, type Socket } from 'socket.io';
import type { ChatController } from '../sala/ChatController';
import type { NarradorVirtualController } from '../sala/NarradorVirtualController';
import type { Credenciales, Sesion } from '../sala/SalaController';
import type { SalaCompartida } from '../../services/sala/SalaCompartida';
import type { SalasService } from '../../services/sala/SalasService';
import { DifusorSocketIo } from './DifusorSocketIo';
import { PETICIONES_PARTES, type ControladoresSala } from './peticionesSala';

export type { ControladoresSala } from './peticionesSala';

/** Bajo /api para que pase por el mismo proxy que el resto de la API. */
export const SALA_SOCKET_PATH = '/api/socket.io';

/** Cómo atiende un controlador de una parte cada petición. */
type Atender = (sesion: Sesion, peticion: unknown, responder: (respuesta: unknown) => void) => void;

/** Lo que se contesta a un evento que no se conoce. */
const DESCONOCIDA = { ok: false, error: 'Petición desconocida.' };

/** Contesta por el ack del evento, si el cliente lo ha pedido. */
const contestar = (ack: unknown) => (respuesta: unknown) => {
  if (typeof ack === 'function') ack(respuesta);
};

/** El cliente reconoce este error: la sala del enlace no existe (o ya se ha cerrado). */
export const SALA_NO_EXISTE = 'SALA_NO_EXISTE';

/** Los controladores de cada sala abierta, montados la primera vez que alguien llega a ella. */
class SalasMontadas {
  private readonly montadas = new WeakMap<SalaCompartida, ControladoresSala>();

  constructor(
    private readonly io: Server,
    private readonly salas: SalasService<SalaCompartida>,
    private readonly controladoresDe: (sala: SalaCompartida) => ControladoresSala,
  ) {}

  /** Los controladores de la sala con ese nombre (el que trae quien llega), o undefined si no está abierta. */
  de(nombre: unknown): ControladoresSala | undefined {
    const sala = this.salas.buscar(nombre);
    if (sala && !this.montadas.has(sala)) this.montar(sala);
    return sala && this.montadas.get(sala);
  }

  /** Lo que pasa en la sala se manda a los suyos por socket.io (ver DifusorSocketIo). */
  private montar(sala: SalaCompartida): void {
    sala.difundirCon(new DifusorSocketIo(this.io, sala.nombre));
    this.montadas.set(sala, this.controladoresDe(sala));
  }
}

/**
 * Aquí solo se identifica: se entra en la sala al completarse la conexión. Si se
 * entrase ya y la conexión se cortara ahora (StrictMode, recarga rápida), nunca
 * llegaría su 'disconnect' y quedaría un participante fantasma.
 */
const identificar = (montadas: SalasMontadas) => async (socket: Socket, next: (error?: Error) => void): Promise<void> => {
  const { auth } = socket.handshake;
  const controladores = montadas.de(auth.sala);
  if (!controladores) return next(new Error(SALA_NO_EXISTE));
  const credenciales = await controladores.sala.identificar(auth);
  if ('error' in credenciales) return next(new Error(credenciales.error));
  socket.data = { credenciales, sala: auth.sala };
  next();
};

/** Ese evento, a quien lo atiende, con la sesión de quien lo manda. */
function escuchar(socket: Socket, evento: string, sesion: Sesion, atender: Atender): void {
  socket.on(evento, (peticion: unknown, ack?: unknown) => atender(sesion, peticion, contestar(ack)));
}

/** Cada evento de cada parte, al método de su controlador. */
function atenderPartes(socket: Socket, controladores: ControladoresSala, sesion: Sesion): void {
  for (const [parte, peticiones] of Object.entries(PETICIONES_PARTES)) {
    const controlador = controladores[parte as keyof typeof PETICIONES_PARTES];
    for (const [evento, metodo] of Object.entries(peticiones)) escuchar(socket, evento, sesion, controlador[metodo as keyof typeof controlador] as Atender);
  }
}

/** Las declaraciones del día con narrador virtual: una por personaje que la tiene. */
function atenderDeclaraciones(socket: Socket, narradorVirtual: NarradorVirtualController, sesion: Sesion): void {
  for (const id of narradorVirtual.declaraciones()) escuchar(socket, `declarar:${id}`, sesion, narradorVirtual.declarar(id) as Atender);
}

/** Lo que puede leer del chat: nada más entrar y cada vez que lo pida. */
function atenderHistorial(socket: Socket, chat: ChatController, sesion: Sesion): void {
  chat.historial(sesion);
  socket.on('chat:historial', () => chat.historial(sesion));
}

/** Lo que no se conoce también se contesta (si espera respuesta): no se queda esperando. */
function contestarLoDesconocido(socket: Socket): void {
  socket.onAny((evento: string, ...argumentos: unknown[]) => {
    if (socket.listeners(evento).length === 0) contestar(argumentos[argumentos.length - 1])(DESCONOCIDA);
  });
}

/**
 * Entra en su sala (sigue abierta: solo se cierran las que llevan mucho sin nadie) y
 * en su grupo: lo que es para todos los de la sala les llega solo a ellos.
 */
const conectar = (montadas: SalasMontadas) => (socket: Socket): void => {
  const controladores = montadas.de(socket.data.sala)!;
  void socket.join(socket.data.sala as string);
  const sesion = controladores.sala.entrar(socket.id, socket.data.credenciales as Credenciales);
  atenderHistorial(socket, controladores.chat, sesion);
  atenderPartes(socket, controladores, sesion);
  atenderDeclaraciones(socket, controladores.narradorVirtual, sesion);
  contestarLoDesconocido(socket);
  socket.on('disconnect', (reason) => controladores.sala.salir(sesion, reason === 'client namespace disconnect'));
};

type ControladoresDe = (sala: SalaCompartida) => ControladoresSala;

/**
 * Las salas de juego por WebSocket (socket.io) sobre ese servidor HTTP: quien llega
 * dice a qué sala va (`sala`, su nombre); cada evento va al controlador de su sala,
 * como las rutas de la API, y lo que pasa en ella se manda por DifusorSocketIo.
 * Un fondo de la sala subido desde el ordenador (data URL) puede pasar de 1 MB.
 */
export function abrirSalaPorSocket(httpServer: HttpServer, salas: SalasService<SalaCompartida>, controladoresDe: ControladoresDe): void {
  const io = new Server(httpServer, { path: SALA_SOCKET_PATH, cors: { origin: '*' }, maxHttpBufferSize: 8 * 1024 * 1024 });
  const montadas = new SalasMontadas(io, salas, controladoresDe);
  io.use(identificar(montadas));
  io.on('connection', conectar(montadas));
}
