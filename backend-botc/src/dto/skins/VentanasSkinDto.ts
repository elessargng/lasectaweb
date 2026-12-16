import type { CartelaVentanaDto } from './CartelaVentanaDto';
import type { ChatVentanaDto } from './ChatVentanaDto';
import type { MarcoVentanaDto } from './MarcoVentanaDto';
import type { PanelVentanaDto } from './PanelVentanaDto';
import type { RepartoVentanaDto } from './RepartoVentanaDto';

/**
 * Lo que cambia una skin en las ventanas de la sala: el reparto de la partida, el
 * panel lateral (la barra de pestañas y el chat) y la cartela del título del guion. Todo es opcional: lo que no dice se
 * queda como siempre. Colores en hex (#rrggbb); tamaños, grosores y radios en px; giros
 * en grados. Lo valida models/skins/ventanas.ts.
 */
export interface VentanasSkinDto {
  /** Las letras de los títulos y del texto de las ventanas: una de la sala o una subida (WOFF2, TTF u OTF). */
  fuentes?: { titulos?: string; texto?: string };
  marco?: MarcoVentanaDto;
  reparto?: RepartoVentanaDto;
  panel?: PanelVentanaDto;
  chat?: ChatVentanaDto;
  cartela?: CartelaVentanaDto;
}
