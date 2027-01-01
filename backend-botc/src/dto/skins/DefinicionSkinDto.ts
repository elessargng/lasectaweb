import type { EfectoPropioDto } from './EfectoPropioDto';
import type { VentanasSkinDto } from './VentanasSkinDto';

/**
 * Lo que cambia una skin de la sala de juego. Todo es opcional: lo que no dice se
 * queda como siempre. Los colores van en hex (#rrggbb) y los recursos (imágenes,
 * vídeos, sonidos, fuentes) son, en el skin.yml, archivos de su carpeta y, para la sala
 * y el gestor, sus rutas públicas (/skins-archivos/<skin>/…).
 * Lo valida models/skins/skins.ts.
 */
export interface DefinicionSkinDto {
  descripcion?: string;
  /** Se pone sola entre esas fechas («MM-DD»; si desde > hasta, cruza el año). */
  temporada?: { desde: string; hasta: string };
  /** Los colores de la paleta que cambia (ver COLORES_SKIN). */
  paleta?: Record<string, string>;
  /** Las fuentes de los títulos y de los rótulos: una de la sala por su nombre (ver FUENTES_SALA) o una subida (WOFF2, TTF u OTF). */
  fuentes?: { titulos?: string; rotulos?: string };
  /** El fondo: una imagen (también animada) o un vídeo en bucle, con su fotograma fijo y el velo oscuro (0–1). */
  fondo?: { url: string; tipo: 'imagen' | 'video'; poster?: string; velo?: number };
  /** Las capas de efectos (ver EFECTOS_SKIN, o «propio» con sus imágenes), entre el fondo y la plaza. */
  /** Quita el cielo estrellado de la noche (el de la sala), para que se vean sus efectos. */
  sinCielo?: boolean;
  efectos?: { efecto: string; intensidad: number; colores?: string[]; cuando: 'siempre' | 'dia' | 'noche'; propio?: EfectoPropioDto }[];
  /** Un velo de color sobre el fondo (intensidad 0–1), fijo o latiendo despacio. */
  resplandor?: { color: string; intensidad: number; latido: boolean };
  /** Las fichas: anverso (y el de los viajeros), reverso (vivo y muerto), un marco por encima y el sudario. */
  ficha?: { anverso?: string; anversoViajero?: string; reverso?: string; reversoMuerta?: string; marco?: string; sudario?: string };
  /** Los marcos de cámara: imagen (border-image, con su corte y grosor en px), color del borde y del aro al hablar. */
  camara?: { marco?: string; corte?: number; grosor?: number; borde?: string; aro?: string };
  /**
   * La plaza: estilo de la silla vacía (ver SILLAS_SKIN) o una propia (sus imágenes por ángulo,
   * ver ANGULOS_SILLA), color del halo, capas de la ciudad del centro que cambia (ver CAPAS_CIUDAD)
   * y lo que oye el lector de pantalla cuando la ciudad anochece y amanece (si cambia lo que se ve).
   */
  plaza?: {
    silla?: string;
    sillas?: Record<string, string>;
    halo?: string;
    ciudad?: Record<string, string>;
    audiodescripcion?: { anochecer?: string; amanecer?: string };
  };
  /** Las velas del voto de los muertos: el color de la cera y el de la llama. */
  vela?: { cera?: string; llama?: string };
  /** La mano levantada que ven todos (ver MANOS_SKIN); sin ella, cada uno la suya. */
  mano?: string;
  /** Una mano propia: su imagen por gesto (ver FORMAS_MANO_SKIN); los que falten, de la que elija cada uno. */
  manos?: Record<string, string>;
  /**
   * Sonidos: el ambiente en bucle (con su volumen 0–1): el de siempre y, si los hay, uno de día y
   * otro de noche, que en su fase sustituyen al de siempre; y los que cambia de la partida: el gong
   * y los de la votación.
   */
  sonidos?: { ambiente?: string; ambienteDia?: string; ambienteNoche?: string; volumen?: number; gong?: string; voto?: string; sinVoto?: string; cuentaAtras?: string };
  /** Las ventanas de la sala: el reparto de la partida y el panel lateral con el chat (ver VentanasSkinDto). */
  ventanas?: VentanasSkinDto;
}
