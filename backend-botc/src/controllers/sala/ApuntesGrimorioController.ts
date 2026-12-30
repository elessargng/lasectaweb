import { ApuntesGrimorioService } from '../../services/sala/ApuntesGrimorioService';
import type { SalaCompartida } from '../../services/sala/SalaCompartida';
import type { Responder } from '../../services/sala/SalaService';
import type { ResultadoAccionDto } from '../../dto/sala/ResultadoAccionDto';
import { campos, como, type Fallo } from './peticion';
import type { Sesion } from './SalaController';

const ASIENTO_DESCONOCIDO: Fallo = { ok: false, error: 'Ese asiento ya no existe.' };

/** Un texto o, si no lo es, vacío: el dominio lo rechaza como a cualquier id que no existe, con su mensaje. */
const cadena = (valor: unknown): string => (typeof valor === 'string' ? valor : '');

/**
 * Los recordatorios y las notas del grimorio del narrador (hoy por WebSocket, ver
 * controllers/rutas/salaPorSocket): cada método lee una petición, se la pasa a
 * ApuntesGrimorioService y contesta. Lo que cambia le llega a cada uno con la sala, por el difusor.
 */
export class ApuntesGrimorioController {
  /** Con la sala de juego: crea su servicio, que la comparte con los de las demás partes. */
  constructor(
    sala: SalaCompartida,
    private readonly apuntesGrimorioService = new ApuntesGrimorioService(sala),
  ) {}

  /** Pone un recordatorio de un personaje: { jugadorId, personajeId, indice }. */
  recordatorio = (sesion: Sesion, peticion: unknown, responder: Responder<ResultadoAccionDto>): void => {
    const { jugadorId, personajeId, indice } = campos(peticion);
    this.como(sesion, responder, (yoId) =>
      this.apuntesGrimorioService.recordatorio(yoId, cadena(jugadorId), cadena(personajeId), typeof indice === 'number' ? indice : NaN),
    );
  };

  /** Pone un recordatorio con texto propio: { jugadorId, texto, icono? }. */
  recordatorioTexto = (sesion: Sesion, peticion: unknown, responder: Responder<ResultadoAccionDto>): void => {
    const { jugadorId, texto: escrito, icono } = campos(peticion);
    this.como(sesion, responder, (yoId) => this.apuntesGrimorioService.recordatorioTexto(yoId, cadena(jugadorId), cadena(escrito), icono));
  };

  /** Quita un recordatorio: { jugadorId, recordatorioId }. */
  quitarRecordatorio = (sesion: Sesion, peticion: unknown, responder: Responder<ResultadoAccionDto>): void => {
    const { jugadorId, recordatorioId } = campos(peticion);
    this.como(sesion, responder, (yoId) =>
      typeof jugadorId === 'string' && typeof recordatorioId === 'string'
        ? this.apuntesGrimorioService.quitarRecordatorio(yoId, jugadorId, recordatorioId)
        : { ok: false, error: 'Petición desconocida.' },
    );
  };

  /** Escribe la nota de un asiento: { jugadorId, texto }. */
  nota = (sesion: Sesion, peticion: unknown, responder: Responder<ResultadoAccionDto>): void => {
    const { jugadorId, texto: escrito } = campos(peticion);
    this.como(sesion, responder, (yoId) => (typeof jugadorId === 'string' ? this.apuntesGrimorioService.nota(yoId, jugadorId, cadena(escrito)) : ASIENTO_DESCONOCIDO));
  };

  /** Borra la nota de un asiento: { jugadorId }. */
  borrarNota = (sesion: Sesion, peticion: unknown, responder: Responder<ResultadoAccionDto>): void => {
    const { jugadorId } = campos(peticion);
    this.como(sesion, responder, (yoId) =>
      typeof jugadorId === 'string' ? this.apuntesGrimorioService.borrarNota(yoId, jugadorId) : { ok: false, error: 'Petición desconocida.' },
    );
  };

  private como<R>(sesion: Sesion, responder: Responder<R | Fallo>, hacer: (yoId: string) => R | Fallo): void {
    como((clave) => this.apuntesGrimorioService.quienEs(clave), sesion, responder, hacer);
  }
}
