import type { PegatinaVentanaDto } from './PegatinaVentanaDto';

/** El panel lateral: la barra de pestañas, sus iconos y los contadores. */
export interface PanelVentanaDto {
  /** La barra: su fondo, la pestaña elegida (fondo y texto) y el texto de las demás. */
  barra?: { fondo?: string; activa?: string; textoActiva?: string; texto?: string };
  /** El icono de cada pestaña y el del botón «Panel» (ver ICONOS_PANEL_SKIN). */
  iconos?: Record<string, string>;
  /** Los contadores (sin leer…). */
  contador?: PegatinaVentanaDto;
}
