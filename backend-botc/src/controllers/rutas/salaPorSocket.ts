import type { Server as HttpServer } from 'http';
import { Server } from 'socket.io';
import type { ApuntesGrimorioController } from '../sala/ApuntesGrimorioController';
import type { AspectoSalaController } from '../sala/AspectoSalaController';
import type { BolsaController } from '../sala/BolsaController';
import type { ChatController } from '../sala/ChatController';
import type { ConversacionesController } from '../sala/ConversacionesController';
import type { VideollamadaController } from '../sala/VideollamadaController';
import type { DiaController } from '../sala/DiaController';
import type { FaseController } from '../sala/FaseController';
import type { FarolController } from '../sala/FarolController';
import type { GrimorioController } from '../sala/GrimorioController';
import type { NarradorVirtualController } from '../sala/NarradorVirtualController';
import type { NocheController } from '../sala/NocheController';
import type { ParticipantesController } from '../sala/ParticipantesController';
import type { PerfilSalaController } from '../sala/PerfilSalaController';
import type { PreparacionController } from '../sala/PreparacionController';
import type { RelojController } from '../sala/RelojController';
import type { RevelacionController } from '../sala/RevelacionController';
import type { SenalamientoController } from '../sala/SenalamientoController';
import type { Credenciales, SalaController, Sesion } from '../sala/SalaController';
import type { SalaCompartida } from '../../services/sala/SalaCompartida';
import type { SalasService } from '../../services/sala/SalasService';
import { DifusorSocketIo } from './DifusorSocketIo';

/** Bajo /api para que pase por el mismo proxy que el resto de la API. */
export const SALA_SOCKET_PATH = '/api/socket.io';

/** Los controladores de la sala: el general y el de cada parte. */
export interface ControladoresSala {
  sala: SalaController;
  apuntes: ApuntesGrimorioController;
  aspecto: AspectoSalaController;
  bolsa: BolsaController;
  chat: ChatController;
  conversaciones: ConversacionesController;
  video: VideollamadaController;
  faroles: FarolController;
  dia: DiaController;
  fase: FaseController;
  grimorio: GrimorioController;
  narradorVirtual: NarradorVirtualController;
  noche: NocheController;
  participantes: ParticipantesController;
  perfil: PerfilSalaController;
  preparacion: PreparacionController;
  reloj: RelojController;
  revelacion: RevelacionController;
  senalamiento: SenalamientoController;
}

/** Los eventos de cada parte de la sala, y el método de su controlador que los atiende. */
const PETICIONES_PARTES = {
  bolsa: {
    'bolsa:meter': 'meter',
    'bolsa:cantidad': 'cantidad',
    'bolsa:vaciar': 'vaciar',
    'bolsa:llenarAlAzar': 'llenarAlAzar',
    'bolsa:aceptarReparto': 'aceptarReparto',
  },
  chat: {
    'chat:enviar': 'enviar',
  },
  conversaciones: {
    'conversacion:invitar': 'invitar',
    'conversacion:pedirUnirse': 'pedirUnirse',
    'conversacion:responder': 'responder',
    'conversacion:cancelar': 'cancelar',
    'conversacion:entrar': 'entrar',
    'conversacion:escuchar': 'escuchar',
    'conversacion:salir': 'salir',
  },
  video: {
    'video:pase': 'pase',
  },
  faroles: {
    'faroles:preparar': 'preparar',
    'faroles:poner': 'poner',
    'faroles:usar': 'usar',
    'faroles:copiar': 'copiar',
  },
  dia: {
    'dia:darPalabra': 'darPalabra',
    'dia:nominar': 'nominar',
    'dia:cerrarNominacion': 'cerrarNominacion',
    'dia:votosNecesarios': 'votosNecesarios',
    'dia:cuentaAtras': 'cuentaAtras',
    'dia:reiniciarVotacion': 'reiniciarVotacion',
    'dia:marcar': 'marcar',
    'dia:desmarcar': 'desmarcar',
    'dia:ejecutar': 'ejecutar',
  },
  fase: {
    'fase:noche': 'irANoche',
    'fase:amanecer': 'amanecer',
    'fase:volverAtras': 'volverAtras',
    'fase:deshacer': 'deshacer',
    'fase:limpiarGrimorio': 'limpiarGrimorio',
  },
  apuntes: {
    'grimorio:recordatorio': 'recordatorio',
    'grimorio:recordatorioTexto': 'recordatorioTexto',
    'grimorio:quitarRecordatorio': 'quitarRecordatorio',
    'grimorio:nota': 'nota',
    'grimorio:borrarNota': 'borrarNota',
  },
  grimorio: {
    'grimorio:personaje': 'personaje',
    'grimorio:intercambiar': 'intercambiar',
    'grimorio:alineamiento': 'alineamiento',
    'grimorio:vida': 'vida',
    'grimorio:confirmarMuerte': 'confirmarMuerte',
    'grimorio:voto': 'voto',
    'grimorio:barquero': 'barquero',
    'grimorio:enviar': 'enviar',
  },
  narradorVirtual: {
    'narradorVirtual:guiones': 'guiones',
    'narradorVirtual:anadir': 'anadir',
    'narradorVirtual:quitar': 'quitar',
    'narradorVirtual:nominar': 'nominar',
    'narradorVirtual:defensa': 'defensa',
    'narradorVirtual:voto': 'voto',
    'narradorVirtual:listo': 'listo',
    'narradorVirtual:seguirNominando': 'seguirNominando',
    'narradorVirtual:terminarReloj': 'terminarReloj',
  },
  noche: {
    'noche:despertar': 'despertar',
    'noche:enviar': 'enviar',
    'noche:despertarHabilidad': 'despertarHabilidad',
    'noche:resolverHabilidad': 'resolverHabilidad',
    'noche:nuevoImp': 'nuevoImp',
    'noche:recordatorio': 'recordatorio',
  },
  perfil: {
    'sala:cambiarNombre': 'cambiarNombre',
    'sala:cambiarAvatar': 'cambiarAvatar',
    'sala:subirAvatar': 'subirAvatar',
    'sala:sonido': 'sonido',
    'sala:estiloMano': 'estiloMano',
    'sala:elegirMano': 'elegirMano',
    'sala:levantarMano': 'levantarMano',
    'sala:levantarDosManos': 'levantarDosManos',
  },
  participantes: {
    'sala:sentarse': 'sentarse',
    'sala:levantarse': 'levantarse',
    'sala:solicitarGrimorio': 'solicitarGrimorio',
    'sala:accesoGrimorio': 'accesoGrimorio',
    'sala:hacerseNarrador': 'hacerseNarrador',
    'sala:dejarDeNarrar': 'dejarDeNarrar',
    'sala:nombrarNarrador': 'nombrarNarrador',
    'sala:quitarNarrador': 'quitarNarrador',
    'sala:levantarJugador': 'levantarJugador',
    'sala:expulsar': 'expulsar',
    'sala:asientos': 'asientos',
  },
  aspecto: {
    'preparacion:fondo': 'fondo',
    'preparacion:skin': 'skin',
  },
  preparacion: {
    'preparacion:configurar': 'configurar',
    'preparacion:privados': 'privados',
    'preparacion:guion': 'guion',
    'preparacion:npc': 'npc',
    'preparacion:bootlegger': 'bootlegger',
    'preparacion:stormcatcher': 'stormcatcher',
    'preparacion:silencio': 'silencio',
    'preparacion:asignarPersonajes': 'asignarPersonajes',
    'preparacion:entregarFichas': 'entregarFichas',
  },
  reloj: {
    'reloj:sonarGong': 'sonarGong',
    'reloj:poner': 'poner',
    'reloj:terminar': 'terminar',
    'reloj:quitar': 'quitar',
  },
  revelacion: {
    'revelacion:empezar': 'empezar',
    'revelacion:revelarFicha': 'revelarFicha',
    'revelacion:terminar': 'terminar',
  },
  senalamiento: {
    'senalamiento:empezar': 'empezar',
    'senalamiento:lilmonsta': 'lilmonsta',
    'senalamiento:terminar': 'terminar',
    'senalamiento:senalar': 'senalar',
  },
} as const satisfies { [P in Exclude<keyof ControladoresSala, 'sala'>]: Record<string, keyof ControladoresSala[P]> };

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
 * Las salas de juego por WebSocket (socket.io) sobre ese servidor HTTP: quien llega
 * dice a qué sala va (`sala`, su nombre); cada evento va al controlador de su sala,
 * como las rutas de la API, y lo que pasa en ella se manda por DifusorSocketIo.
 */
export function abrirSalaPorSocket(
  httpServer: HttpServer,
  salas: SalasService<SalaCompartida>,
  controladoresDe: (sala: SalaCompartida) => ControladoresSala,
): void {
  const io = new Server(httpServer, {
    path: SALA_SOCKET_PATH,
    cors: { origin: '*' },
    // Un fondo de la sala subido desde el ordenador (data URL) puede pasar de 1 MB
    maxHttpBufferSize: 8 * 1024 * 1024,
  });
  const montadas = new SalasMontadas(io, salas, controladoresDe);

  // Aquí solo se identifica: se entra en la sala al completarse la conexión. Si se
  // entrase ya y la conexión se cortara ahora (StrictMode, recarga rápida), nunca
  // llegaría su 'disconnect' y quedaría un participante fantasma.
  io.use(async (socket, next) => {
    const { auth } = socket.handshake;
    const controladores = montadas.de(auth.sala);
    if (!controladores) return next(new Error(SALA_NO_EXISTE));
    const credenciales = await controladores.sala.identificar(auth);
    if ('error' in credenciales) return next(new Error(credenciales.error));
    socket.data = { credenciales, sala: auth.sala };
    next();
  });

  io.on('connection', (socket) => {
    // Su sala sigue abierta: solo se cierran las que llevan mucho sin nadie
    const controladores = montadas.de(socket.data.sala)!;
    const { sala: salaController } = controladores;
    // En el grupo de su sala: lo que es para todos los de la sala les llega solo a ellos
    void socket.join(socket.data.sala as string);
    const sesion = salaController.entrar(socket.id, socket.data.credenciales as Credenciales);
    // Lo que puede leer del chat, nada más entrar
    controladores.chat.historial(sesion);
    for (const [parte, peticiones] of Object.entries(PETICIONES_PARTES)) {
      const controlador = controladores[parte as keyof typeof PETICIONES_PARTES];
      for (const [evento, metodo] of Object.entries(peticiones)) {
        const atender = controlador[metodo as keyof typeof controlador] as Atender;
        socket.on(evento, (peticion: unknown, ack?: unknown) => atender(sesion, peticion, contestar(ack)));
      }
    }
    // Las declaraciones del día con narrador virtual: una por personaje que la tiene
    for (const id of controladores.narradorVirtual.declaraciones()) {
      const atender = controladores.narradorVirtual.declarar(id) as Atender;
      socket.on(`declarar:${id}`, (peticion: unknown, ack?: unknown) => atender(sesion, peticion, contestar(ack)));
    }
    socket.on('chat:historial', () => controladores.chat.historial(sesion));
    // Lo que no se conoce también se contesta (si espera respuesta): no se queda esperando
    socket.onAny((evento: string, ...argumentos: unknown[]) => {
      if (socket.listeners(evento).length === 0) contestar(argumentos[argumentos.length - 1])(DESCONOCIDA);
    });
    socket.on('disconnect', (reason) => salaController.salir(sesion, reason === 'client namespace disconnect'));
  });
}
