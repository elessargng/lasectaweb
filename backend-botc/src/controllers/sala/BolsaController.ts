import { BolsaService } from '../../services/sala/BolsaService';
import type { SalaCompartida } from '../../services/sala/SalaCompartida';
import type { Responder } from '../../services/sala/SalaService';
import type { ResultadoAccionDto } from '../../dto/sala/ResultadoAccionDto';
import type { ResultadoBolsaAlAzarDto } from '../../dto/sala/ResultadoBolsaAlAzarDto';
import { campos, como, type Fallo } from './peticion';
import type { Sesion } from './SalaController';

const PERSONAJE_DESCONOCIDO: Fallo = { ok: false, error: 'Ese personaje no va en la bolsa.' };

/**
 * La bolsa de la sala (hoy por WebSocket, ver controllers/rutas/salaPorSocket): cada método lee una
 * petición, se la pasa a BolsaService y contesta. Lo que cambia le llega a cada uno
 * con la sala, por el difusor.
 */
export class BolsaController {
  /** Con la sala de juego: crea su servicio, que la comparte con los de las demás partes. */
  constructor(
    sala: SalaCompartida,
    private readonly bolsaService = new BolsaService(sala),
  ) {}

  /** Mete un personaje en la bolsa o lo saca: { personajeId }. */
  meter = (sesion: Sesion, peticion: unknown, responder: Responder<ResultadoAccionDto>): void => {
    const { personajeId } = campos(peticion);
    this.como(sesion, responder, (yoId) =>
      typeof personajeId === 'string' ? this.bolsaService.meter(yoId, personajeId) : PERSONAJE_DESCONOCIDO,
    );
  };

  /** Cuántas fichas de un personaje: { personajeId, cantidad }. */
  cantidad = (sesion: Sesion, peticion: unknown, responder: Responder<ResultadoAccionDto>): void => {
    const { personajeId, cantidad } = campos(peticion);
    this.como(sesion, responder, (yoId) => {
      if (typeof personajeId !== 'string') return PERSONAJE_DESCONOCIDO;
      if (typeof cantidad !== 'number') return { ok: false, error: 'Cantidad desconocida.' };
      return this.bolsaService.cantidad(yoId, personajeId, cantidad);
    });
  };

  vaciar = (sesion: Sesion, _peticion: unknown, responder: Responder<ResultadoAccionDto>): void => {
    this.como(sesion, responder, (yoId) => this.bolsaService.vaciar(yoId));
  };

  llenarAlAzar = (sesion: Sesion, _peticion: unknown, responder: Responder<ResultadoBolsaAlAzarDto>): void => {
    this.como(sesion, responder, (yoId) => this.bolsaService.llenarAlAzar(yoId));
  };

  /** Da por bueno el reparto (su firma, «7:5/0/1/1») o deja de darlo: { firma: string | null }. */
  aceptarReparto = (sesion: Sesion, peticion: unknown, responder: Responder<ResultadoAccionDto>): void => {
    const { firma } = campos(peticion);
    this.como(sesion, responder, (yoId) =>
      firma === null || (typeof firma === 'string' && firma.length <= 100)
        ? this.bolsaService.aceptarReparto(yoId, firma)
        : { ok: false, error: 'Reparto desconocido.' },
    );
  };

  private como<R>(sesion: Sesion, responder: Responder<R | Fallo>, hacer: (yoId: string) => R | Fallo): void {
    como((clave) => this.bolsaService.quienEs(clave), sesion, responder, hacer);
  }
}
