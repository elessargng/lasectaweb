import type { BurbujaVentanaDto } from './BurbujaVentanaDto';
import type { PegatinaVentanaDto } from './PegatinaVentanaDto';
import type { TextoVentanaDto } from './TextoVentanaDto';

/** El chat: título, conversación elegida, estado vacío, burbujas (de los demás y propias) y el campo de escribir. */
export interface ChatVentanaDto {
  titulo?: TextoVentanaDto;
  /** La conversación elegida. */
  canal?: PegatinaVentanaDto;
  /** Sin mensajes: su icono, el estallido de detrás y el tamaño del título (px). */
  vacio?: { icono?: string; estallido?: string; tamano?: number };
  burbuja?: BurbujaVentanaDto;
  propia?: BurbujaVentanaDto;
  /** El campo de escribir: fondo y borde; el botón de enviar: su color y su icono. */
  entrada?: { fondo?: string; borde?: string; enviar?: string; iconoEnviar?: string };
}
