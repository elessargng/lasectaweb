import { FaseService } from '../../services/sala/FaseService';
import type { SalaCompartida } from '../../services/sala/SalaCompartida';
import type { Responder } from '../../services/sala/SalaService';
import type { ResultadoAccionDto } from '../../dto/sala/ResultadoAccionDto';
import { como, type Fallo } from './peticion';
import type { Sesion } from './SalaController';

/**
 * El paso de las fases de la partida (hoy por WebSocket, ver controllers/rutas/salaPorSocket): cada
 * método se lo pide a FaseService y contesta (no llevan datos). Lo que cambia le
 * llega a cada uno con la sala, por el difusor.
 */
export class FaseController {
  /** Con la sala de juego: crea su servicio, que la comparte con los de las demás partes. */
  constructor(
    sala: SalaCompartida,
    private readonly faseService = new FaseService(sala),
  ) {}

  irANoche = (sesion: Sesion, _peticion: unknown, responder: Responder<ResultadoAccionDto>): void => {
    this.como(sesion, responder, (yoId) => this.faseService.irANoche(yoId));
  };

  amanecer = (sesion: Sesion, _peticion: unknown, responder: Responder<ResultadoAccionDto>): void => {
    this.como(sesion, responder, (yoId) => this.faseService.amanecer(yoId));
  };

  volverAtras = (sesion: Sesion, _peticion: unknown, responder: Responder<ResultadoAccionDto>): void => {
    this.como(sesion, responder, (yoId) => this.faseService.volverAtras(yoId));
  };

  /** Contesta (valor) qué se ha deshecho: el caso de uso de ese paso. */
  deshacer = (sesion: Sesion, _peticion: unknown, responder: Responder<ResultadoAccionDto>): void => {
    this.como(sesion, responder, (yoId) => this.faseService.deshacer(yoId));
  };

  limpiarGrimorio = (sesion: Sesion, _peticion: unknown, responder: Responder<ResultadoAccionDto>): void => {
    this.como(sesion, responder, (yoId) => this.faseService.limpiarGrimorio(yoId));
  };

  private como<R>(sesion: Sesion, responder: Responder<R | Fallo>, hacer: (yoId: string) => R | Fallo): void {
    como((clave) => this.faseService.quienEs(clave), sesion, responder, hacer);
  }
}
