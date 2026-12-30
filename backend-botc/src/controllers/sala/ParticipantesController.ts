import { ParticipantesService } from '../../services/sala/ParticipantesService';
import type { SalaCompartida } from '../../services/sala/SalaCompartida';
import type { Responder } from '../../services/sala/SalaService';
import type { ResultadoAccionDto } from '../../dto/sala/ResultadoAccionDto';
import { campos, como, type Fallo } from './peticion';
import type { Sesion } from './SalaController';
import type { CambioAsientosDto } from '../../dto/sala/CambioAsientosDto';

const FUERA_DE_LA_SALA: Fallo = { ok: false, error: 'Esa persona ya no está en la sala.' };

/** El cambio de asientos que se pide, o null si no se entiende. */
function cambioAsientos(peticion: unknown): CambioAsientosDto | null {
  const { cambio, desde, hasta } = campos(peticion);
  if (cambio === 'añadir' || cambio === 'quitar' || cambio === 'mezclar') return { cambio };
  if (cambio === 'mover' && typeof desde === 'string' && typeof hasta === 'string') return { cambio, desde, hasta };
  return null;
}

/**
 * Dónde está cada uno en la sala y con qué papel (hoy por WebSocket, ver controllers/rutas/salaPorSocket):
 * los asientos, los papeles, quién ve el grimorio y a quién se saca. Cada método
 * lee una petición, se la pasa a ParticipantesService y contesta. Lo que cambia le
 * llega a cada uno con la sala, por el difusor.
 */
export class ParticipantesController {
  /** Con la sala de juego: crea su servicio, que la comparte con los de las demás partes. */
  constructor(
    sala: SalaCompartida,
    private readonly participantesService = new ParticipantesService(sala),
  ) {}

  /** Se sienta en un asiento libre: { jugadorId }. */
  sentarse = (sesion: Sesion, peticion: unknown, responder: Responder<ResultadoAccionDto>): void => {
    const { jugadorId } = campos(peticion);
    this.como(sesion, responder, (yoId) =>
      typeof jugadorId === 'string' ? this.participantesService.sentarse(yoId, jugadorId) : { ok: false, error: 'Asiento desconocido.' },
    );
  };

  levantarse = (sesion: Sesion, _peticion: unknown, responder: Responder<ResultadoAccionDto>): void => {
    this.como(sesion, responder, (yoId) => this.participantesService.levantarse(yoId));
  };

  solicitarGrimorio = (sesion: Sesion, _peticion: unknown, responder: Responder<ResultadoAccionDto>): void => {
    this.como(sesion, responder, (yoId) => this.participantesService.solicitarGrimorio(yoId));
  };

  /** Responde a quien pide ver el grimorio: { participanteId, conceder: boolean }. */
  accesoGrimorio = (sesion: Sesion, peticion: unknown, responder: Responder<ResultadoAccionDto>): void => {
    const { participanteId, conceder } = campos(peticion);
    this.como(sesion, responder, (yoId) => {
      if (typeof participanteId !== 'string') return { ok: false, error: 'Esa persona ya no es visitante de la sala.' };
      if (typeof conceder !== 'boolean') return { ok: false, error: 'Respuesta desconocida.' };
      return this.participantesService.accesoGrimorio(yoId, participanteId, conceder);
    });
  };

  hacerseNarrador = (sesion: Sesion, _peticion: unknown, responder: Responder<ResultadoAccionDto>): void => {
    this.como(sesion, responder, (yoId) => this.participantesService.hacerseNarrador(yoId));
  };

  dejarDeNarrar = (sesion: Sesion, _peticion: unknown, responder: Responder<ResultadoAccionDto>): void => {
    this.como(sesion, responder, (yoId) => this.participantesService.dejarDeNarrar(yoId));
  };

  /** Sobre otro participante: { participanteId }. */
  nombrarNarrador = (sesion: Sesion, peticion: unknown, responder: Responder<ResultadoAccionDto>): void => {
    this.sobreOtro(sesion, peticion, responder, (yoId, id) => this.participantesService.nombrarNarrador(yoId, id));
  };

  quitarNarrador = (sesion: Sesion, peticion: unknown, responder: Responder<ResultadoAccionDto>): void => {
    this.sobreOtro(sesion, peticion, responder, (yoId, id) => this.participantesService.quitarNarrador(yoId, id));
  };

  levantarJugador = (sesion: Sesion, peticion: unknown, responder: Responder<ResultadoAccionDto>): void => {
    this.sobreOtro(sesion, peticion, responder, (yoId, id) => this.participantesService.levantarJugador(yoId, id));
  };

  expulsar = (sesion: Sesion, peticion: unknown, responder: Responder<ResultadoAccionDto>): void => {
    this.sobreOtro(sesion, peticion, responder, (yoId, id) => this.participantesService.expulsar(yoId, id));
  };

  /** Los asientos: { cambio: 'añadir' | 'quitar' | 'mezclar' } o { cambio: 'mover', desde, hasta }. */
  asientos = (sesion: Sesion, peticion: unknown, responder: Responder<ResultadoAccionDto>): void => {
    const cambio = cambioAsientos(peticion);
    this.como(sesion, responder, (yoId) =>
      cambio ? this.participantesService.asientos(yoId, cambio) : { ok: false, error: 'Cambio de asientos desconocido.' },
    );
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
    como((clave) => this.participantesService.quienEs(clave), sesion, responder, hacer);
  }
}
