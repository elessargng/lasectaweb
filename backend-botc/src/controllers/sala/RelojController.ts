import { RelojService } from '../../services/sala/RelojService';
import type { SalaCompartida } from '../../services/sala/SalaCompartida';
import type { Responder } from '../../services/sala/SalaService';
import type { ResultadoAccionDto } from '../../dto/sala/ResultadoAccionDto';
import { campos, como, type Fallo } from './peticion';
import type { Sesion } from './SalaController';

/**
 * El gong y el reloj del narrador (hoy por WebSocket, ver controllers/rutas/salaPorSocket): cada
 * método lee una petición, se la pasa a RelojService y contesta. Lo que cambia le
 * llega a cada uno con la sala, por el difusor.
 */
export class RelojController {
  /** Con la sala de juego: crea su servicio, que la comparte con los de las demás partes. */
  constructor(
    sala: SalaCompartida,
    private readonly relojService = new RelojService(sala),
  ) {}

  sonarGong = (sesion: Sesion, _peticion: unknown, responder: Responder<ResultadoAccionDto>): void => {
    this.como(sesion, responder, (yoId) => this.relojService.sonarGong(yoId));
  };

  /** Pone el reloj: { segundos, mensaje? }. */
  poner = (sesion: Sesion, peticion: unknown, responder: Responder<ResultadoAccionDto>): void => {
    const { segundos, mensaje } = campos(peticion);
    this.como(sesion, responder, (yoId) => {
      if (typeof segundos !== 'number') return { ok: false, error: 'Indica cuánto dura el reloj.' };
      if (mensaje !== undefined && typeof mensaje !== 'string') return { ok: false, error: 'Mensaje no válido.' };
      return this.relojService.poner(yoId, segundos, mensaje ?? '');
    });
  };

  terminar = (sesion: Sesion, _peticion: unknown, responder: Responder<ResultadoAccionDto>): void => {
    this.como(sesion, responder, (yoId) => this.relojService.terminar(yoId));
  };

  quitar = (sesion: Sesion, _peticion: unknown, responder: Responder<ResultadoAccionDto>): void => {
    this.como(sesion, responder, (yoId) => this.relojService.quitar(yoId));
  };

  private como<R>(sesion: Sesion, responder: Responder<R | Fallo>, hacer: (yoId: string) => R | Fallo): void {
    como((clave) => this.relojService.quienEs(clave), sesion, responder, hacer);
  }
}
