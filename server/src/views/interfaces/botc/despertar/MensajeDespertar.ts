import type { EleccionDespertar } from './EleccionDespertar';
import type { Fase } from '../partida/Fase';
import type { Alineamiento } from '../../../tipos/botc/Alineamiento';
import type { FichaDespertar } from '../../../tipos/botc/despertar/FichaDespertar';
import type { TarjetaDespertar } from '../../../tipos/botc/despertar/TarjetaDespertar';

/** Lo que se manda mientras alguien está despierto: una ficha o una tarjeta, con lo que lleve. */
export interface MensajeDespertar {
  id: string;
  /** 'narrador', o el id del jugador que contesta. */
  autor: string;
  ficha: FichaDespertar | null;
  tarjeta: TarjetaDespertar | null;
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
  /**
   * Solo informa de otros: no despierta por su habilidad (la información de los
   * malvados, decirle a uno que es el nuevo Imp). Lo demás del narrador de noche sí,
   * aunque conteste que no la usa: es lo que ve la Camarera (ver Despertares.despiertos).
   */
  porOtros: boolean;
  /** En qué momento de la partida se mandó («Noche 2»). */
  fase: { momento: Fase['momento']; numero: number };
  /** ms */
  hora: number;
}
