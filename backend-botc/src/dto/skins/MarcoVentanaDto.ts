/** El marco común de las ventanas: fondo (color, imagen y trama de puntos), borde, sombra dura y filo. */
export interface MarcoVentanaDto {
  fondo?: string;
  imagen?: string;
  trama?: string;
  borde?: string;
  /** El grosor del borde, en px. */
  grosor?: number;
  /** El radio de las esquinas, en px. */
  radio?: number;
  /** La sombra dura, desplazada abajo a la derecha. */
  sombra?: string;
  /** Un segundo filo, por fuera del borde, con su resplandor. */
  filo?: string;
}
