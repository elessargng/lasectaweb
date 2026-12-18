import type { PegatinaVentanaDto } from './PegatinaVentanaDto';
import type { TextoVentanaDto } from './TextoVentanaDto';
import type { TipoRepartoDto } from './TipoRepartoDto';

/** El reparto de la partida: la forma de cada tipo, el título, los vivos, el número y cada tipo. */
export interface RepartoVentanaDto {
  /** Arcos de piedra (los de siempre) o tarjetas con su icono. */
  forma?: 'arco' | 'tarjeta';
  titulo?: TextoVentanaDto;
  /** «7/7 jugadores vivos», como pegatina. */
  vivos?: PegatinaVentanaDto;
  numero?: { tamano?: number; color?: string };
  /** Por tipo: aldeanos, forasteros, esbirros, demonios (ver TIPOS_REPARTO_SKIN). */
  tipos?: Record<string, TipoRepartoDto>;
}
