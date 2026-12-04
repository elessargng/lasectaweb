import type { Fase } from './partida';
import type { Alineamiento } from './sala';

/**
 * Un despertar: lo que se dicen el narrador y un jugador (aunque no lo juegue
 * nadie). Se abre de noche y dura hasta limpiar el grimorio; se pueden tener
 * varios a la vez, uno por jugador. Cerrar su ventana es cosa de cada uno (en su
 * navegador): el despertar sigue. Solo lo reciben los narradores y quien juega a
 * ese jugador.
 */
export interface DespertarEnCurso {
  jugador: string;
  mensajes: MensajeDespertar[];
}

/**
 * El despertar guiado de una fila del orden de noche (solo con el guion Trouble
 * Brewing, de momento): el personaje despierta según su habilidad. Si elige, solo
 * puede elegir lo que ella le deja y el recordatorio se pone solo; si recibe
 * información, se calcula y se manda sola. Uno por personaje con habilidad y ficha en la plaza,
 * y los de la primera noche para los esbirros y el demonio ('esbirros' y 'demonios').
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

/** Un desenlace posible de lo que hace el demonio: quién muere (null: nadie) y quien gasta su habilidad, con su recordatorio. */
export interface DesenlaceDespertar {
  muere: string | null;
  gasta?: { asiento: string; personaje: string; texto: string };
}

/** La elección que pide una habilidad: a cuántos jugadores y si puede elegirse a sí mismo. */
export interface EleccionDespertar {
  cantidad: number;
  puedeElegirse: boolean;
}

/** Lo que se manda mientras alguien está despierto: una ficha o una tarjeta, con lo que lleve. */
export interface MensajeDespertar {
  id: string;
  /** 'narrador', o el id del jugador que contesta. */
  autor: string;
  ficha: IdFichaDespertar | null;
  tarjeta: IdTarjetaDespertar | null;
  /** ids de jugador. */
  jugadores: string[];
  /** ids de personaje. */
  personajes: string[];
  texto: string | null;
  /** «Tú eres»: el alineamiento, si se dice. */
  alineamiento: Alineamiento | null;
  /**
   * «Haz una elección» de una habilidad (el despertar guiado):
   * a cuántos jugadores elige y si puede elegirse a sí mismo. El jugador solo puede
   * contestar con la ficha «Jugador» y justo esos. null: una elección libre.
   */
  eleccion: EleccionDespertar | null;
  /**
   * Lo ha mandado el despertar guiado (la habilidad del que despierta). Si es lo
   * último del narrador y no le pide que elija, el jugador solo contesta
   * «Entendido» o con un texto («Personalizado»).
   */
  guiado: boolean;
  /** En qué momento de la partida se mandó («Noche 2»). */
  fase: { momento: Fase['momento']; numero: number };
  /** ms */
  hora: number;
}

/** Una respuesta posible: lo que se manda y, con quien puede registrar como otra cosa, cómo registra cada uno para que salga. */
export interface OpcionDespertar {
  envio: EnvioDespertar;
  registros: { jugador: string; como: Registro }[];
}

/**
 * Lo que dice el despertar guiado al narrador (el cliente lo pone en palabras):
 * - faltaRecordatorio: hay que poner antes ese recordatorio (de ese personaje, con ese texto);
 * - envenenado / borracho: el que despierta está droison;
 * - muerto: el de la ficha está muerto;
 * - noMuere: el Ravenkeeper no muere esta noche;
 * - registro: en lo que se calcula entra quien puede registrar como otra cosa (`jugador`);
 * - sinEfecto: estaba droison al elegir; se le ha contestado sin poner el recordatorio;
 * - protegido: el demonio ha elegido a uno protegido (`jugador`): no muere;
 * - desenlaces: lo que ha hecho el demonio a `jugador` puede acabar de varias maneras
 *   (el Alcalde la rebota): a quién le llega en cada una (null: a nadie) y el
 *   recordatorio de quien gasta su habilidad; decide el narrador, la primera sin él;
 * - elegido: a quién ha elegido (`jugadores`);
 * - pocosJugadores: hay menos de 7 jugadores: los esbirros y el demonio no se despiertan;
 * - faltanFaroles: el narrador aún no ha puesto los 3 faroles del demonio.
 */
export type AvisoHabilidad =
  | { tipo: 'faltaRecordatorio'; personaje: string; texto: string }
  | { tipo: 'envenenado' | 'borracho' | 'muerto' | 'noMuere' | 'sinEfecto' | 'pocosJugadores' | 'faltanFaroles' }
  | { tipo: 'registro' | 'protegido'; jugador: string }
  | { tipo: 'desenlaces'; jugador: string; desenlaces: DesenlaceDespertar[] }
  | { tipo: 'elegido'; jugadores: string[] };

/** Lo que se manda en un despertar, sin quién, cuándo ni elección. */
export type EnvioDespertar = Omit<MensajeDespertar, 'id' | 'autor' | 'fase' | 'hora' | 'eleccion' | 'guiado' | 'porOtros'>;

/**
 * Cómo está el despertar guiado de una fila del orden de noche:
 * - listo: se hace solo, con un clic;
 * - falta: falta algo en el grimorio (ver los avisos) y no se puede;
 * - revisar: el narrador mira lo propuesto (las opciones) y lo cambia si quiere antes de mandarlo;
 * - esperando: se le ha pedido que elija y aún no ha contestado;
 * - hecho: ya está, esta noche.
 */
export type EstadoHabilidad = 'listo' | 'falta' | 'revisar' | 'esperando' | 'hecho';

/** Las fichas que se mandan al despertar a alguien (su catálogo, en botc/despertar.ts). */
export type IdFichaDespertar =
  | 'entendido' | 'si' | 'no' | 'bueno' | 'malvado'
  | 'cero' | 'uno' | 'dos' | 'tres' | 'cuatro' | 'cinco'
  | 'jugador' | 'personaje' | 'personalizado';

/**
 * Cómo registra en una opción quien puede registrar como otra cosa (ver
 * Percepcion): como bueno o malvado, el demonio o no, un esbirro o no, o ni lo
 * uno ni lo otro.
 */
export type Registro = 'bueno' | 'malvado' | 'demonio' | 'noDemonio' | 'esbirro' | 'noEsbirro' | 'niDemonioNiEsbirro';

/** Las tarjetas que manda el narrador al despertar a alguien (su catálogo, en botc/despertar.ts). */
export type IdTarjetaDespertar =
  'habilidad' | 'eleccion' | 'noEnJuego' | 'demonio' | 'esbirros' | 'tuEres' | 'esteJugadorEs' | 'teHaElegido';
