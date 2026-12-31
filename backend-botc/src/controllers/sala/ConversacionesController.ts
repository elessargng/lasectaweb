import { ConversacionesService } from '../../services/sala/ConversacionesService';
import type { SalaCompartida } from '../../services/sala/SalaCompartida';
import type { Responder } from '../../services/sala/SalaService';
import type { ResultadoAccionDto } from '../../dto/sala/ResultadoAccionDto';
import { campos, como } from './peticion';
import type { Sesion } from './SalaController';

const DESCONOCIDA: ResultadoAccionDto = { ok: false, error: 'Petición desconocida.' };

/** Lo que se hace con el texto que trae la petición (con quién, qué invitación, qué conversación). */
type Hacer = (yoId: string, valor: string) => ResultadoAccionDto;
type Atender = (sesion: Sesion, peticion: unknown, responder: Responder<ResultadoAccionDto>) => void;

/**
 * Las conversaciones privadas de la sala (hoy por WebSocket, ver controllers/rutas/salaPorSocket):
 * cada método lee una petición, se la pasa a ConversacionesService y contesta. Lo
 * que cambia le llega a cada uno con la sala, por el difusor.
 */
export class ConversacionesController {
  /** Con la sala de juego: crea su servicio, que la comparte con los de las demás partes. */
  constructor(
    sala: SalaCompartida,
    private readonly conversacionesService = new ConversacionesService(sala),
  ) {}

  /** Invita a alguien a hablar en privado: { con }. */
  invitar = this.conTexto('con', (yoId, con) => this.conversacionesService.invitar(yoId, con));

  /** Pide unirse a la conversación de alguien: { con }. */
  pedirUnirse = this.conTexto('con', (yoId, con) => this.conversacionesService.pedirUnirse(yoId, con));

  /** Acepta o rechaza una invitación: { invitacion, aceptar }. */
  responder: Atender = (sesion, peticion, responder) =>
    this.conTexto('invitacion', (yoId, invitacion) =>
      this.conversacionesService.responderInvitacion(yoId, invitacion, campos(peticion).aceptar === true),
    )(sesion, peticion, responder);

  /** Retira una invitación: { invitacion }. */
  cancelar = this.conTexto('invitacion', (yoId, invitacion) => this.conversacionesService.cancelarInvitacion(yoId, invitacion));

  /** Un narrador entra en una conversación: { conversacion }. */
  entrar = this.conTexto('conversacion', (yoId, conversacion) => this.conversacionesService.entrar(yoId, conversacion));

  /** Un visitante escucha una conversación: { conversacion }. */
  escuchar = this.conTexto('conversacion', (yoId, conversacion) => this.conversacionesService.escuchar(yoId, conversacion));

  salir: Atender = (sesion, _peticion, responder) => {
    como((clave) => this.conversacionesService.quienEs(clave), sesion, responder, (yoId) => this.conversacionesService.salir(yoId));
  };

  /** Una petición de conversación: hace falta seguir en la sala y traer ese campo (un texto). */
  private conTexto(campo: string, hacer: Hacer): Atender {
    return (sesion, peticion, responder) => {
      const valor = campos(peticion)[campo];
      como((clave) => this.conversacionesService.quienEs(clave), sesion, responder, (yoId) =>
        typeof valor === 'string' ? hacer(yoId, valor) : DESCONOCIDA,
      );
    };
  }
}
