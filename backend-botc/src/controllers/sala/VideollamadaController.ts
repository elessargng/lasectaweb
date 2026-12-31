import type { SalaCompartida } from '../../services/sala/SalaCompartida';
import type { Responder } from '../../services/sala/SalaService';
import { VideollamadaService, type PaseVideo } from '../../services/sala/VideollamadaService';
import type { ResultadoAccionDto } from '../../dto/sala/ResultadoAccionDto';
import { campos, comoAsincrono } from './peticion';
import type { Sesion } from './SalaController';

const DESCONOCIDA: ResultadoAccionDto = { ok: false, error: 'Petición desconocida.' };

/**
 * La videollamada de la sala (hoy por WebSocket, ver controllers/rutas/salaPorSocket): lee la
 * petición del pase, se la pasa a VideollamadaService y contesta.
 */
export class VideollamadaController {
  /** Con la sala de juego: crea su servicio, que la comparte con los de las demás partes. */
  constructor(
    sala: SalaCompartida,
    private readonly videollamadaService = new VideollamadaService(sala),
  ) {}

  /** El pase a la videollamada: { sala: 'principal' (la plaza) | su conversación privada }. */
  pase = (sesion: Sesion, peticion: unknown, responder: Responder<ResultadoAccionDto & Partial<PaseVideo>>): void => {
    const { sala } = campos(peticion);
    comoAsincrono((clave) => this.videollamadaService.quienEs(clave), sesion, responder, async (yoId) =>
      typeof sala === 'string' ? this.videollamadaService.pase(yoId, sala) : DESCONOCIDA,
    );
  };
}
