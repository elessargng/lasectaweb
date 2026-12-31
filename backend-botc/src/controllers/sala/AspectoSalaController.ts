import { AspectoSalaService } from '../../services/sala/AspectoSalaService';
import type { SalaCompartida } from '../../services/sala/SalaCompartida';
import type { Responder } from '../../services/sala/SalaService';
import type { ResultadoAccionDto } from '../../dto/sala/ResultadoAccionDto';
import { campos, comoAsincrono } from './peticion';
import type { Sesion } from './SalaController';

/**
 * El aspecto de la sala (hoy por WebSocket, ver controllers/rutas/salaPorSocket): el fondo y la
 * skin. Cada método lee una petición, se la pasa a AspectoSalaService y contesta. Lo
 * que cambia le llega a cada uno con la sala, por el difusor.
 */
export class AspectoSalaController {
  /** Con la sala de juego: crea su servicio, que la comparte con los de las demás partes. */
  constructor(
    sala: SalaCompartida,
    private readonly aspectoSalaService = new AspectoSalaService(sala),
  ) {}

  /** Cambia el fondo: { predeterminado: true }, { imagen: data URL } o { biblioteca: id de la versión }. */
  fondo = (sesion: Sesion, peticion: unknown, responder: Responder<ResultadoAccionDto>): void => {
    const { predeterminado, imagen, biblioteca } = campos(peticion);
    comoAsincrono((clave) => this.aspectoSalaService.quienEs(clave), sesion, responder, async (yoId) => {
      if (predeterminado === true) return this.aspectoSalaService.fondo(yoId, { predeterminado: true });
      if (imagen !== undefined) return this.aspectoSalaService.fondo(yoId, { imagen });
      if (typeof biblioteca === 'string') return this.aspectoSalaService.fondo(yoId, { biblioteca });
      return { ok: false, error: 'Fondo desconocido.' };
    });
  };

  /** Pone la skin de la sala: { skin: id de una publicada, o null para quitarla }. */
  skin = (sesion: Sesion, peticion: unknown, responder: Responder<ResultadoAccionDto>): void => {
    const { skin } = campos(peticion);
    comoAsincrono((clave) => this.aspectoSalaService.quienEs(clave), sesion, responder, async (yoId) =>
      skin === null || typeof skin === 'string'
        ? this.aspectoSalaService.skin(yoId, skin)
        : { ok: false, error: 'Esa skin no existe o no está publicada.' },
    );
  };
}
