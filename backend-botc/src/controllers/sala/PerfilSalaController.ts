import { PerfilSalaService } from '../../services/sala/PerfilSalaService';
import type { SalaCompartida } from '../../services/sala/SalaCompartida';
import type { Responder } from '../../services/sala/SalaService';
import type { ResultadoAccionDto } from '../../dto/sala/ResultadoAccionDto';
import { campos, como, type Fallo } from './peticion';
import type { Sesion } from './SalaController';

const ESTADO_DESCONOCIDO: Fallo = { ok: false, error: 'Estado desconocido.' };

/**
 * Cómo se muestra cada uno en la sala (hoy por WebSocket, ver controllers/rutas/salaPorSocket): el
 * nombre, el avatar, el sonido y la mano. Cada método lee una petición, se la pasa a
 * PerfilSalaService y contesta. Lo que cambia le llega a cada uno con la sala, por el difusor.
 */
export class PerfilSalaController {
  /** Con la sala de juego: crea su servicio, que la comparte con los de las demás partes. */
  constructor(
    sala: SalaCompartida,
    private readonly perfilSalaService = new PerfilSalaService(sala),
  ) {}

  /** Su nombre: { nombre } (vacío: el de su cuenta). */
  cambiarNombre = (sesion: Sesion, peticion: unknown, responder: Responder<ResultadoAccionDto>): void => {
    const { nombre } = campos(peticion);
    this.como(sesion, responder, (yoId) => this.perfilSalaService.cambiarNombre(yoId, typeof nombre === 'string' ? nombre : ''));
  };

  /** Su avatar: { avatar } (uno de la sala, una imagen ya subida o null). */
  cambiarAvatar = (sesion: Sesion, peticion: unknown, responder: Responder<ResultadoAccionDto>): void => {
    const { avatar = null } = campos(peticion);
    this.como(sesion, responder, (yoId) => this.perfilSalaService.cambiarAvatar(yoId, avatar));
  };

  /** Sube un avatar: { imagen } (data URL). */
  subirAvatar = (sesion: Sesion, peticion: unknown, responder: Responder<ResultadoAccionDto>): void => {
    const { imagen } = campos(peticion);
    this.como(sesion, responder, (yoId) => this.perfilSalaService.subirAvatar(yoId, imagen));
  };

  /** { sinSonido: boolean }. */
  sonido = (sesion: Sesion, peticion: unknown, responder: Responder<ResultadoAccionDto>): void => {
    const { sinSonido } = campos(peticion);
    this.como(sesion, responder, (yoId) => (typeof sinSonido === 'boolean' ? this.perfilSalaService.sonido(yoId, sinSonido) : ESTADO_DESCONOCIDO));
  };

  /** { estilo }. */
  estiloMano = (sesion: Sesion, peticion: unknown, responder: Responder<ResultadoAccionDto>): void => {
    const { estilo } = campos(peticion);
    this.como(sesion, responder, (yoId) =>
      typeof estilo === 'string' ? this.perfilSalaService.estiloMano(yoId, estilo) : { ok: false, error: 'Estilo de mano desconocido.' },
    );
  };

  /** { forma }. */
  elegirMano = (sesion: Sesion, peticion: unknown, responder: Responder<ResultadoAccionDto>): void => {
    const { forma } = campos(peticion);
    this.como(sesion, responder, (yoId) =>
      typeof forma === 'string' ? this.perfilSalaService.elegirMano(yoId, forma) : { ok: false, error: 'Forma de mano desconocida.' },
    );
  };

  /** { levantada: boolean }. */
  levantarMano = (sesion: Sesion, peticion: unknown, responder: Responder<ResultadoAccionDto>): void => {
    const { levantada } = campos(peticion);
    this.como(sesion, responder, (yoId) => (typeof levantada === 'boolean' ? this.perfilSalaService.levantarMano(yoId, levantada) : ESTADO_DESCONOCIDO));
  };

  levantarDosManos = (sesion: Sesion, _peticion: unknown, responder: Responder<ResultadoAccionDto>): void => {
    this.como(sesion, responder, (yoId) => this.perfilSalaService.levantarDosManos(yoId));
  };

  private como<R>(sesion: Sesion, responder: Responder<R | Fallo>, hacer: (yoId: string) => R | Fallo): void {
    como((clave) => this.perfilSalaService.quienEs(clave), sesion, responder, hacer);
  }
}
