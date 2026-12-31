import { ChatService } from '../../services/sala/ChatService';
import type { SalaCompartida } from '../../services/sala/SalaCompartida';
import type { Responder } from '../../services/sala/SalaService';
import type { ResultadoAccionDto } from '../../dto/sala/ResultadoAccionDto';
import { campos, como } from './peticion';
import type { Sesion } from './SalaController';

/**
 * Los mensajes de texto de la sala (hoy por WebSocket, ver controllers/rutas/salaPorSocket): cada
 * método lee una petición, se la pasa a ChatService y contesta. Los mensajes le
 * llegan a quien puede leerlos por el difusor.
 */
export class ChatController {
  /** Con la sala de juego: crea su servicio, que la comparte con los de las demás partes. */
  constructor(
    sala: SalaCompartida,
    private readonly chatService = new ChatService(sala),
  ) {}

  /** Un mensaje de texto: { para: 'general' | 'visitantes' | id de participante, texto }. */
  enviar = (sesion: Sesion, peticion: unknown, responder: Responder<ResultadoAccionDto>): void => {
    const { para, texto } = campos(peticion);
    como((clave) => this.chatService.quienEs(clave), sesion, responder, (yoId) =>
      typeof para === 'string' && typeof texto === 'string' ? this.chatService.enviarYRepartir(yoId, para, texto) : { ok: false, error: 'Mensaje desconocido.' },
    );
  };

  /** Al entrar, y al cambiar de papel (cambia lo que se puede leer): le manda su historial. */
  historial = ({ clave, conexion }: Sesion): void => {
    this.chatService.mandarHistorial(clave, conexion);
  };
}
