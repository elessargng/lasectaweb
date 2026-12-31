import type { AvisoHabilidad, EleccionDespertar, EnvioDespertar, EstadoHabilidad, FichaDespertar, OpcionDespertar } from './despertar';
import type { ContextoNoche, HabilidadNocturna } from './habilidades/HabilidadNocturna';

/**
 * Si lo que contesta el de un asiento no es lo que le pide su habilidad (cuántos
 * jugadores elige y si puede elegirse a sí mismo): el error, o null.
 */
export function errorDeEleccion(pide: EleccionDespertar, mensaje: { ficha: FichaDespertar | null; jugadores: string[] }, jugadorId: string): string | null {
  const cuantos = pide.cantidad === 1 ? 'un jugador' : `${pide.cantidad} jugadores`;
  if (mensaje.ficha !== 'jugador' || mensaje.jugadores.length !== pide.cantidad) return `Elige ${cuantos}.`;
  if (!pide.puedeElegirse && mensaje.jugadores.includes(jugadorId)) return 'No puedes elegirte a ti.';
  return null;
}

/**
 * Cómo está el despertar guiado de una fila del orden de noche: quién despierta,
 * qué le falta y lo que se propone mandarle.
 */
export interface HabilidadNoche {
  /** El personaje, o 'esbirros' / 'demonios'. */
  personaje: string;
  /** El jugador que despierta (el de la ficha); con 'esbirros' o 'demonios', el primero. */
  jugador: string;
  /** Todos los que despiertan: el de la ficha o, con 'esbirros' y 'demonios', cada uno. */
  jugadores: string[];
  estado: EstadoHabilidad;
  avisos: AvisoHabilidad[];
  /** Lo que se propone mandar (revisar: una o varias, la primera es la de verdad). */
  opciones: OpcionDespertar[];
}

/** Lo que el despertar guiado necesita de la sala. */
export interface EntornoDespertarGuiado {
  ctx: ContextoNoche;
  /** Las habilidades de noche del guion, por personaje. */
  habilidades: () => ReadonlyMap<string, HabilidadNocturna>;
  /** Es de noche. */
  noche: () => boolean;
  /** Abre el despertar de un asiento (ver Despertares.despertar). */
  despertar: (jugadorId: string) => string | null;
  /** Los asientos despertados esta noche por su habilidad (ver Despertares.despiertos). */
  despiertos: () => string[];
  /** Manda algo del narrador a un asiento (con `eleccion`, se le pide que elija; `porOtros`: ver MensajeDespertar). */
  mandar: (jugadorId: string, envio: EnvioDespertar, eleccion?: EleccionDespertar, porOtros?: boolean) => void;
  /** A lo último que se le ha mandado a un asiento aún le falta el «Entendido» (ver Despertares.porEntender). */
  porEntender: (jugadorId: string) => boolean;
  /** Pone un recordatorio de un personaje (por su texto) en un asiento; único en la plaza. */
  ponerRecordatorio: (jugadorId: string, personaje: string, texto: string) => void;
  /** Mata de noche (la muerte queda pendiente): la habilidad de ese personaje. */
  matarDeNoche: (jugadorId: string, personaje: string) => void;
  /** Envía el grimorio de la partida a quien se sienta en el asiento. */
  enviarGrimorio: (jugadorId: string) => void;
  cambiarPersonaje: (jugadorId: string, personaje: string) => void;
}

/** Lo que se le manda a un asiento: un despertar. */
export interface Envio {
  envio: EnvioDespertar;
  eleccion?: EleccionDespertar;
  /** Solo le informa de otros (ver MensajeDespertar.porOtros). */
  porOtros?: boolean;
}

/** Lo que ya se ha hecho esta noche con una habilidad. */
export interface Turno {
  personaje: string;
  asiento: string;
  estado: 'esperando' | 'revisar' | 'hecho';
  avisos: AvisoHabilidad[];
  opciones: OpcionDespertar[];
}

/** El despertar guiado en un momento (ver DespertarGuiado.instantanea). */
export interface InstantaneaGuiado {
  turnos: Turno[];
  impQueMuere: string | null;
  colas: [string, Envio[]][];
}
