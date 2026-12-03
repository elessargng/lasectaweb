import type { DesenlaceDespertar } from '../../../interfaces/botc/despertar/DesenlaceDespertar';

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
