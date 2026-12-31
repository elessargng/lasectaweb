import { NarradoresService } from '../../services/sala/NarradoresService';
import type { SalaCompartida } from '../../services/sala/SalaCompartida';
import type { Responder } from '../../services/sala/SalaService';
import type { ResultadoAccionDto } from '../../dto/sala/ResultadoAccionDto';
import { campos, como, type Fallo } from './peticion';
import type { Sesion } from './SalaController';

const FUERA_DE_LA_SALA: Fallo = { ok: false, error: 'Esa persona ya no está en la sala.' };

/**
 * Quién narra en la sala (hoy por WebSocket, ver controllers/rutas/salaPorSocket):
 * hacerse narrador o dejarlo, nombrar o quitar a otro, y pedir serlo cuando ya hay
 * uno. Cada método lee una petición, se la pasa a NarradoresService y contesta.
 */
export class NarradoresController {
  /** Con la sala de juego: crea su servicio, que la comparte con los de las demás partes. */
  constructor(
    sala: SalaCompartida,
    private readonly narradoresService = new NarradoresService(sala),
  ) {}

  hacerseNarrador = (sesion: Sesion, _peticion: unknown, responder: Responder<ResultadoAccionDto>): void => {
    this.como(sesion, responder, (yoId) => this.narradoresService.hacerseNarrador(yoId));
  };

  solicitarNarrador = (sesion: Sesion, _peticion: unknown, responder: Responder<ResultadoAccionDto>): void => {
    this.como(sesion, responder, (yoId) => this.narradoresService.solicitarNarrador(yoId));
  };

  /** Responde a quien pide ser narrador: { participanteId, aceptar: boolean }. */
  responderNarrador = (sesion: Sesion, peticion: unknown, responder: Responder<ResultadoAccionDto>): void => {
    const { aceptar } = campos(peticion);
    this.sobreOtro(sesion, peticion, responder, (yoId, id) =>
      typeof aceptar === 'boolean' ? this.narradoresService.responderNarrador(yoId, id, aceptar) : { ok: false, error: 'Respuesta desconocida.' },
    );
  };

  dejarDeNarrar = (sesion: Sesion, _peticion: unknown, responder: Responder<ResultadoAccionDto>): void => {
    this.como(sesion, responder, (yoId) => this.narradoresService.dejarDeNarrar(yoId));
  };

  /** Sobre otro participante: { participanteId }. */
  nombrarNarrador = (sesion: Sesion, peticion: unknown, responder: Responder<ResultadoAccionDto>): void => {
    this.sobreOtro(sesion, peticion, responder, (yoId, id) => this.narradoresService.nombrarNarrador(yoId, id));
  };

  quitarNarrador = (sesion: Sesion, peticion: unknown, responder: Responder<ResultadoAccionDto>): void => {
    this.sobreOtro(sesion, peticion, responder, (yoId, id) => this.narradoresService.quitarNarrador(yoId, id));
  };

  /** Lo que se hace sobre otro participante: { participanteId }. */
  private sobreOtro(
    sesion: Sesion,
    peticion: unknown,
    responder: Responder<ResultadoAccionDto>,
    hacer: (yoId: string, participanteId: string) => ResultadoAccionDto,
  ): void {
    const { participanteId } = campos(peticion);
    this.como(sesion, responder, (yoId) => (typeof participanteId === 'string' ? hacer(yoId, participanteId) : FUERA_DE_LA_SALA));
  }

  private como<R>(sesion: Sesion, responder: Responder<R | Fallo>, hacer: (yoId: string) => R | Fallo): void {
    como((clave) => this.narradoresService.quienEs(clave), sesion, responder, hacer);
  }
}
