import type { PegatinaVentanaDto } from './PegatinaVentanaDto';
import type { TextoVentanaDto } from './TextoVentanaDto';

/**
 * La cartela del título del guion, en el centro de la cabecera: su fondo (con trama de
 * puntos), su borde, su sombra dura y su giro; el título (con un contorno del color
 * del borde), la versión del guion (lo que acaba su nombre: «Alpha08d», «v2») como
 * pegatina y el autor.
 */
export interface CartelaVentanaDto {
  fondo?: string;
  trama?: string;
  borde?: string;
  grosor?: number;
  sombra?: string;
  giro?: number;
  titulo?: TextoVentanaDto;
  version?: PegatinaVentanaDto;
  autor?: { color?: string; giro?: number };
}
