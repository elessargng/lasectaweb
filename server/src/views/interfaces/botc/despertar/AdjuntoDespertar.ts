import type { FichaDespertar } from '../../../tipos/botc/despertar/FichaDespertar';
import type { TarjetaDespertar } from '../../../tipos/botc/despertar/TarjetaDespertar';

export const ADJUNTOS_DESPERTAR: Partial<Record<FichaDespertar | TarjetaDespertar, AdjuntoDespertar>> = {
  jugador: { jugadores: true },
  personaje: { personajes: true },
  personalizado: { texto: true },
  noEnJuego: { personajes: true },
  demonio: { jugadores: true },
  esbirros: { jugadores: true },
  tuEres: { personajes: true, alineamiento: true },
  esteJugadorEs: { jugadores: true, personajes: true },
  teHaElegido: { personajes: true },
};

/** Lo que lleva cada ficha o tarjeta además de sí misma. */
export interface AdjuntoDespertar {
  jugadores?: boolean;
  personajes?: boolean;
  texto?: boolean;
  /** Un alineamiento (bueno o malvado), opcional. */
  alineamiento?: boolean;
}
